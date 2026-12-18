<?php
declare(strict_types=1);

namespace DevVault;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Integrazione con il plugin jwt-auth: avviso dipendenza, registrazione utenti e /auth/me.
 */
class Auth_Helper {

	public function register(): void {
		add_action( 'admin_notices', array( $this, 'dependency_notice' ) );
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
		add_action( 'delete_user', array( Snippets_Repository::class, 'delete_all_for_user' ) );
	}

	public static function is_logged_in(): bool {
		return is_user_logged_in();
	}

	public static function jwt_auth_active(): bool {
		if ( ! function_exists( 'is_plugin_active' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}
		return is_plugin_active( 'jwt-auth/jwt-auth.php' ) || ( is_multisite() && is_plugin_active_for_network( 'jwt-auth/jwt-auth.php' ) );
	}

	public function dependency_notice(): void {
		if ( self::jwt_auth_active() || ! current_user_can( 'activate_plugins' ) ) {
			return;
		}
		printf(
			'<div class="notice notice-error"><p><strong>DevVault API</strong> richiede il plugin <strong>JWT Auth – WordPress JSON Web Token Authentication</strong> (slug <code>jwt-auth</code>). Installalo e attivalo, altrimenti il login non funzionerà.</p></div>'
		);
	}

	public function register_routes(): void {
		register_rest_route(
			'devvault/v1',
			'/auth/register',
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'register_user' ),
				'permission_callback' => '__return_true',
			)
		);
		register_rest_route(
			'devvault/v1',
			'/auth/me',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $this, 'me' ),
				'permission_callback' => static function (): bool {
					return is_user_logged_in();
				},
			)
		);
	}

	public function register_user( \WP_REST_Request $request ) {
		$params   = (array) $request->get_json_params();
		$username = sanitize_user( (string) ( $params['username'] ?? '' ), true );
		$email    = sanitize_email( (string) ( $params['email'] ?? '' ) );
		$password = (string) ( $params['password'] ?? '' );

		if ( strlen( $username ) < 3 || ! validate_username( $username ) ) {
			return new \WP_Error( 'devvault_invalid_username', 'Username non valido (almeno 3 caratteri).', array( 'status' => 400 ) );
		}
		if ( ! is_email( $email ) ) {
			return new \WP_Error( 'devvault_invalid_email', 'Email non valida.', array( 'status' => 400 ) );
		}
		if ( strlen( $password ) < 6 ) {
			return new \WP_Error( 'devvault_weak_password', 'La password deve avere almeno 6 caratteri.', array( 'status' => 400 ) );
		}
		if ( username_exists( $username ) || email_exists( $email ) ) {
			return new \WP_Error( 'devvault_user_exists', 'Username o email già in uso.', array( 'status' => 409 ) );
		}

		$user_id = wp_create_user( $username, $password, $email );
		if ( is_wp_error( $user_id ) ) {
			return new \WP_Error( 'devvault_register_failed', $user_id->get_error_message(), array( 'status' => 400 ) );
		}
		$user = get_userdata( $user_id );
		$user->set_role( 'subscriber' );

		Snippets_Repository::create(
			$user_id,
			array(
				'title'       => 'Benvenuto in DevVault',
				'description' => 'Il tuo primo snippet: modificalo o eliminalo quando vuoi.',
				'code'        => "console.log('Hello, DevVault!');",
				'language'    => 'javascript',
				'is_favorite' => false,
				'tags'        => array( 'benvenuto' ),
			)
		);

		return new \WP_REST_Response( $this->user_payload( $user ), 201 );
	}

	public function me() {
		return $this->user_payload( wp_get_current_user() );
	}

	/** @return array{id:int,username:string,email:string,display_name:string} */
	private function user_payload( \WP_User $user ): array {
		return array(
			'id'           => (int) $user->ID,
			'username'     => $user->user_login,
			'email'        => $user->user_email,
			'display_name' => $user->display_name,
		);
	}
}
