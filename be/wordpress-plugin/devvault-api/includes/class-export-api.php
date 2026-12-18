<?php
declare(strict_types=1);

namespace DevVault;

use Dompdf\Dompdf;
use Dompdf\Options;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Export JSON / CSV / XLSX / PDF degli snippet dell'utente (rispetta i filtri attivi).
 */
class Export_Api {

	private const HEADERS    = array( 'ID', 'Titolo', 'Linguaggio', 'Descrizione', 'Codice', 'Tag', 'Preferito', 'Data Creazione' );
	private const MAX_WIDTHS = array( 8, 32, 16, 40, 80, 28, 11, 20 );

	public function register(): void {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	public function register_routes(): void {
		register_rest_route(
			'devvault/v1',
			'/snippets/export',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $this, 'export' ),
				'permission_callback' => static function (): bool {
					return is_user_logged_in();
				},
			)
		);
	}

	public function export( \WP_REST_Request $request ) {
		$format = strtolower( (string) ( $request->get_param( 'format' ) ?: 'json' ) );
		if ( ! in_array( $format, array( 'json', 'csv', 'xlsx', 'pdf' ), true ) ) {
			return new \WP_Error( 'devvault_bad_format', 'Formato non supportato (json, csv, xlsx, pdf).', array( 'status' => 400 ) );
		}
		if ( 'xlsx' === $format && ! class_exists( Spreadsheet::class ) ) {
			return $this->missing_library( 'phpoffice/phpspreadsheet' );
		}
		if ( 'pdf' === $format && ! class_exists( Dompdf::class ) ) {
			return $this->missing_library( 'dompdf/dompdf' );
		}

		$snippets = Snippets_Repository::find_all( get_current_user_id(), Snippets_Repository::filters_from_request( $request ) );
		$user     = wp_get_current_user();
		$filename = 'devvault-snippets-' . gmdate( 'Y-m-d' ) . '.' . $format;

		switch ( $format ) {
			case 'json':
				$body = wp_json_encode(
					array(
						'exported_at' => gmdate( 'c' ),
						'count'       => count( $snippets ),
						'snippets'    => $snippets,
					),
					JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
				);
				$this->output( $body, 'application/json; charset=utf-8', $filename );
				break;
			case 'csv':
				$this->output( $this->build_csv( $snippets ), 'text/csv; charset=utf-8', $filename );
				break;
			case 'xlsx':
				$this->output( $this->build_xlsx( $snippets ), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', $filename );
				break;
			default:
				$this->output( $this->build_pdf( $snippets, $user->display_name ), 'application/pdf', $filename );
		}
		return null; // Non raggiungibile: output() termina con exit.
	}

	private function missing_library( string $package ): \WP_Error {
		return new \WP_Error(
			'devvault_missing_library',
			"Libreria mancante: esegui 'composer install' nella cartella del plugin ($package).",
			array( 'status' => 501 )
		);
	}

	private function output( string $body, string $mime, string $filename ): void {
		while ( ob_get_level() > 0 ) {
			ob_end_clean();
		}
		nocache_headers();
		header( 'Content-Type: ' . $mime );
		header( 'Content-Disposition: attachment; filename="' . $filename . '"; filename*=UTF-8\'\'' . rawurlencode( $filename ) );
		header( 'Content-Length: ' . strlen( $body ) );
		echo $body; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
		exit;
	}

	/** @param array<string,mixed> $s */
	private function row( array $s ): array {
		return array(
			$s['id'],
			$s['title'],
			$s['language'],
			$s['description'],
			$s['code'],
			implode( ', ', $s['tags'] ),
			$s['is_favorite'] ? 'Sì' : 'No',
			$s['created_at'],
		);
	}

	/** Neutralizza le formule (CSV injection) quando il file viene aperto con Excel. */
	private function csv_safe( $value ) {
		return is_string( $value ) && preg_match( '/^[=+\-@\t\r]/', $value ) ? "'" . $value : $value;
	}

	private function build_csv( array $snippets ): string {
		$fh = fopen( 'php://temp', 'r+' );
		fputcsv( $fh, self::HEADERS, ',', '"', '\\' );
		foreach ( $snippets as $s ) {
			fputcsv( $fh, array_map( array( $this, 'csv_safe' ), $this->row( $s ) ), ',', '"', '\\' );
		}
		rewind( $fh );
		$csv = (string) stream_get_contents( $fh );
		fclose( $fh );
		return "\xEF\xBB\xBF" . $csv;
	}

	private function build_xlsx( array $snippets ): string {
		$spreadsheet = new Spreadsheet();
		$sheet       = $spreadsheet->getActiveSheet();
		$sheet->setTitle( 'Snippets' );

		$rows = array_merge( array( self::HEADERS ), array_map( array( $this, 'row' ), $snippets ) );
		foreach ( $rows as $r => $row ) {
			foreach ( $row as $c => $value ) {
				// Tipo stringa esplicito per i testi: evita l'interpretazione come formule.
				$type = is_int( $value ) ? DataType::TYPE_NUMERIC : DataType::TYPE_STRING;
				$sheet->setCellValueExplicit( array( $c + 1, $r + 1 ), $value, $type );
			}
		}

		foreach ( self::HEADERS as $c => $header ) {
			$longest = strlen( $header );
			foreach ( array_slice( $rows, 1 ) as $row ) {
				foreach ( explode( "\n", (string) $row[ $c ] ) as $line ) {
					$longest = max( $longest, mb_strlen( $line ) );
				}
			}
			$col = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex( $c + 1 );
			$sheet->getColumnDimension( $col )->setWidth( min( self::MAX_WIDTHS[ $c ], $longest + 2 ) );
		}

		$last = count( $rows );
		$sheet->getStyle( 'A1:H1' )->getFont()->setBold( true )->getColor()->setRGB( 'FFFFFF' );
		$sheet->getStyle( 'A1:H1' )->getFill()->setFillType( Fill::FILL_SOLID )->getStartColor()->setRGB( '2563EB' );
		$sheet->getStyle( "A1:H$last" )->getAlignment()->setVertical( Alignment::VERTICAL_TOP );
		$sheet->getStyle( "E2:E$last" )->getAlignment()->setWrapText( true );
		$sheet->getStyle( "E2:E$last" )->getFont()->setName( 'Courier New' );
		$sheet->getStyle( "D2:D$last" )->getAlignment()->setWrapText( true );
		$sheet->freezePane( 'A2' );

		$tmp = wp_tempnam( 'devvault-xlsx' );
		( new Xlsx( $spreadsheet ) )->save( $tmp );
		$data = (string) file_get_contents( $tmp );
		wp_delete_file( $tmp );
		return $data;
	}

	private function build_pdf( array $snippets, string $username ): string {
		$e    = static fn( string $v ): string => htmlspecialchars( $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8' );
		$html = '<html><head><meta charset="UTF-8"><style>
			body{font-family:"DejaVu Sans",sans-serif;font-size:11px;color:#222}
			h1{font-size:20px;margin:0 0 4px} .meta{color:#666;font-size:9px;margin-bottom:14px;border-bottom:1px solid #ccc;padding-bottom:8px}
			.snippet{margin-bottom:18px} h2{font-size:14px;margin:0 0 2px} .lang{color:#1565c0;font-weight:bold}
			.tags{color:#555} .desc{margin:4px 0}
			pre{font-family:"DejaVu Sans Mono",monospace;font-size:8.5px;background:#f4f4f6;border:1px solid #ddd;padding:6px;white-space:pre-wrap;word-wrap:break-word}
		</style></head><body>';
		$html .= '<h1>DevVault - Raccolta snippet</h1><div class="meta">Utente: ' . $e( $username ) . ' &middot; Generato il ' . $e( wp_date( 'd/m/Y H:i' ) ) . ' &middot; ' . count( $snippets ) . ' snippet</div>';

		foreach ( $snippets as $s ) {
			$html .= '<div class="snippet"><h2>' . ( $s['is_favorite'] ? '&#9733; ' : '' ) . $e( $s['title'] ) . '</h2>';
			$html .= '<div><span class="lang">' . $e( $s['language'] ) . '</span></div>';
			if ( $s['tags'] ) {
				$html .= '<div class="tags">Tag: ' . $e( implode( ', ', $s['tags'] ) ) . '</div>';
			}
			if ( $s['description'] ) {
				$html .= '<div class="desc">' . nl2br( $e( $s['description'] ) ) . '</div>';
			}
			$html .= '<pre>' . $e( str_replace( "\t", '  ', $s['code'] ) ) . '</pre></div>';
		}
		$html .= '</body></html>';

		$options = new Options();
		$options->set( 'isRemoteEnabled', false );
		$options->set( 'defaultFont', 'DejaVu Sans' );
		$dompdf = new Dompdf( $options );
		$dompdf->loadHtml( $html, 'UTF-8' );
		$dompdf->setPaper( 'A4' );
		$dompdf->render();
		return (string) $dompdf->output();
	}
}
