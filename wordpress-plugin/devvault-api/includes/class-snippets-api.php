<?php
declare(strict_types=1);

namespace DevVault;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * CRUD snippet.
 */
class Snippets_Api {

	public function register(): void {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	public function register_routes(): void {
		$perm = array( Auth_Helper::class, 'is_logged_in' );

		register_rest_route(
			'devvault/v1',
			'/snippets',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'list_snippets' ),
					'permission_callback' => $perm,
				),
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => array( $this, 'create_snippet' ),
					'permission_callback' => $perm,
				),
			)
		);
		register_rest_route(
			'devvault/v1',
			'/snippets/(?P<id>\d+)',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => array( $this, 'get_snippet' ),
					'permission_callback' => $perm,
				),
				array(
					'methods'             => \WP_REST_Server::EDITABLE,
					'callback'            => array( $this, 'update_snippet' ),
					'permission_callback' => $perm,
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => array( $this, 'delete_snippet' ),
					'permission_callback' => $perm,
				),
			)
		);
		register_rest_route(
			'devvault/v1',
			'/snippets/(?P<id>\d+)/favorite',
			array(
				'methods'             => 'PATCH',
				'callback'            => array( $this, 'toggle_favorite' ),
				'permission_callback' => $perm,
			)
		);
	}

	private static function not_found(): \WP_Error {
		return new \WP_Error( 'devvault_not_found', 'Snippet non trovato.', array( 'status' => 404 ) );
	}

	public function list_snippets( \WP_REST_Request $request ) {
		return Snippets_Repository::find_all( get_current_user_id(), Snippets_Repository::filters_from_request( $request ) );
	}

	public function get_snippet( \WP_REST_Request $request ) {
		$snippet = Snippets_Repository::find( get_current_user_id(), (int) $request['id'] );
		return $snippet ?? self::not_found();
	}

	public function create_snippet( \WP_REST_Request $request ) {
		$data = $this->validate( $request );
		if ( is_wp_error( $data ) ) {
			return $data;
		}
		$user_id = get_current_user_id();
		$id      = Snippets_Repository::create( $user_id, $data );
		return new \WP_REST_Response( Snippets_Repository::find( $user_id, $id ), 201 );
	}

	public function update_snippet( \WP_REST_Request $request ) {
		$data = $this->validate( $request );
		if ( is_wp_error( $data ) ) {
			return $data;
		}
		$user_id = get_current_user_id();
		$id      = (int) $request['id'];
		if ( ! Snippets_Repository::update( $user_id, $id, $data ) ) {
			return self::not_found();
		}
		return Snippets_Repository::find( $user_id, $id );
	}

	public function delete_snippet( \WP_REST_Request $request ) {
		if ( ! Snippets_Repository::delete( get_current_user_id(), (int) $request['id'] ) ) {
			return self::not_found();
		}
		return new \WP_REST_Response( null, 204 );
	}

	public function toggle_favorite( \WP_REST_Request $request ) {
		$user_id = get_current_user_id();
		$id      = (int) $request['id'];
		if ( ! Snippets_Repository::toggle_favorite( $user_id, $id ) ) {
			return self::not_found();
		}
		return Snippets_Repository::find( $user_id, $id );
	}

	/** @return array<string,mixed>|\WP_Error */
	private function validate( \WP_REST_Request $request ) {
		$p = (array) $request->get_json_params();

		$title    = sanitize_text_field( (string) ( $p['title'] ?? '' ) );
		$language = Snippets_Repository::sanitize_language( (string) ( $p['language'] ?? '' ) );
		$code     = (string) ( $p['code'] ?? '' ); // Il codice non viene sanitizzato per preservarlo intatto.
		$tags     = is_array( $p['tags'] ?? null ) ? array_slice( array_map( 'strval', $p['tags'] ), 0, 30 ) : array();

		$errors = array();
		if ( '' === $title ) {
			$errors['title'] = 'Titolo obbligatorio';
		}
		if ( '' === trim( $code ) ) {
			$errors['code'] = 'Codice obbligatorio';
		}
		if ( '' === $language ) {
			$errors['language'] = 'Linguaggio obbligatorio';
		}
		if ( $errors ) {
			return new \WP_Error( 'devvault_invalid_data', 'Dati non validi: ' . implode( ', ', $errors ), array( 'status' => 400, 'details' => $errors ) );
		}

		return array(
			'title'       => mb_substr( $title, 0, 190 ),
			'description' => sanitize_textarea_field( (string) ( $p['description'] ?? '' ) ),
			'code'        => $code,
			'language'    => $language,
			'is_favorite' => filter_var( $p['is_favorite'] ?? false, FILTER_VALIDATE_BOOLEAN ),
			'tags'        => $tags,
		);
	}
}
