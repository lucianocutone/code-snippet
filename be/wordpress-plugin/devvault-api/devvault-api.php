<?php
/**
 * Plugin Name:       DevVault API
 * Description:       REST API per DevVault: gestione di snippet di codice, tag ed export. Richiede il plugin JWT Auth.
 * Version:           1.0.0
 * Requires at least: 6.0
 * Requires PHP:      8.1
 * Author:            DevVault
 * License:           GPL-2.0-or-later
 * Text Domain:       devvault-api
 */

declare(strict_types=1);

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'DEVVAULT_VERSION', '1.0.0' );
define( 'DEVVAULT_PLUGIN_FILE', __FILE__ );
define( 'DEVVAULT_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );

if ( file_exists( DEVVAULT_PLUGIN_DIR . 'vendor/autoload.php' ) ) {
	require_once DEVVAULT_PLUGIN_DIR . 'vendor/autoload.php';
}

require_once DEVVAULT_PLUGIN_DIR . 'includes/class-activator.php';
require_once DEVVAULT_PLUGIN_DIR . 'includes/class-cors.php';
require_once DEVVAULT_PLUGIN_DIR . 'includes/class-snippets-repository.php';
require_once DEVVAULT_PLUGIN_DIR . 'includes/class-auth-helper.php';
require_once DEVVAULT_PLUGIN_DIR . 'includes/class-snippets-api.php';
require_once DEVVAULT_PLUGIN_DIR . 'includes/class-tags-api.php';
require_once DEVVAULT_PLUGIN_DIR . 'includes/class-export-api.php';

register_activation_hook( __FILE__, array( \DevVault\Activator::class, 'activate' ) );

add_action(
	'plugins_loaded',
	static function (): void {
		// Aggiorna lo schema quando cambia la versione del plugin.
		\DevVault\Activator::maybe_upgrade();

		( new \DevVault\Cors() )->register();
		( new \DevVault\Auth_Helper() )->register();
		( new \DevVault\Snippets_Api() )->register();
		( new \DevVault\Tags_Api() )->register();
		( new \DevVault\Export_Api() )->register();
	}
);
