<?php
declare(strict_types=1);

namespace DevVault;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * CORS per il frontend React.
 *
 * Gli origin consentiti si configurano con la costante DEVVAULT_ALLOWED_ORIGINS (array) in wp-config.php
 * oppure con il filtro `devvault_allowed_origins`. Default: http://localhost:5173.
 */
class Cors {

	public function register(): void {
		add_action( 'rest_api_init', array( $this, 'send_headers' ), 15 );
		add_filter( 'jwt_auth_cors_allow_headers', array( $this, 'allow_headers' ) );
	}

	/** @return string[] */
	private function allowed_origins(): array {
		$origins = defined( 'DEVVAULT_ALLOWED_ORIGINS' ) ? (array) DEVVAULT_ALLOWED_ORIGINS : array( 'http://localhost:5173' );
		return (array) apply_filters( 'devvault_allowed_origins', $origins );
	}

	public function allow_headers( $headers ): string {
		$list = array_filter( array_map( 'trim', explode( ',', (string) $headers ) ) );
		foreach ( array( 'Authorization', 'Content-Type' ) as $h ) {
			if ( ! in_array( $h, $list, true ) ) {
				$list[] = $h;
			}
		}
		return implode( ', ', $list );
	}

	public function send_headers(): void {
		// Gli header vanno inviati subito: le risposte di export terminano con exit prima di rest_pre_serve_request.
		remove_filter( 'rest_pre_serve_request', 'rest_send_cors_headers' );

		$origin  = isset( $_SERVER['HTTP_ORIGIN'] ) ? esc_url_raw( wp_unslash( $_SERVER['HTTP_ORIGIN'] ) ) : '';
		$allowed = $this->allowed_origins();

		if ( $origin && ( in_array( '*', $allowed, true ) || in_array( untrailingslashit( $origin ), $allowed, true ) ) ) {
			header( 'Access-Control-Allow-Origin: ' . $origin );
			header( 'Vary: Origin', false );
			header( 'Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS' );
			header( 'Access-Control-Allow-Headers: ' . $this->allow_headers( 'Authorization, Content-Type' ) );
			header( 'Access-Control-Expose-Headers: Content-Disposition' );
			header( 'Access-Control-Max-Age: 600' );
		}

		if ( isset( $_SERVER['REQUEST_METHOD'] ) && 'OPTIONS' === $_SERVER['REQUEST_METHOD'] ) {
			status_header( 200 );
			exit;
		}
	}
}
