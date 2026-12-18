<?php
declare(strict_types=1);

namespace DevVault;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Elenco tag dell'utente con conteggio.
 */
class Tags_Api {

	public function register(): void {
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
	}

	public function register_routes(): void {
		register_rest_route(
			'devvault/v1',
			'/tags',
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => static fn() => Snippets_Repository::tag_counts( get_current_user_id() ),
				'permission_callback' => array( Auth_Helper::class, 'is_logged_in' ),
			)
		);
	}
}
