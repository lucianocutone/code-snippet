<?php
declare(strict_types=1);

namespace DevVault;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Creazione/aggiornamento delle tabelle custom.
 */
class Activator {

	private const DB_VERSION_OPTION = 'devvault_db_version';

	public static function activate(): void {
		self::create_tables();
		update_option( self::DB_VERSION_OPTION, DEVVAULT_VERSION );
	}

	public static function maybe_upgrade(): void {
		if ( get_option( self::DB_VERSION_OPTION ) !== DEVVAULT_VERSION ) {
			self::activate();
		}
	}

	public static function create_tables(): void {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$charset = $wpdb->get_charset_collate();
		$p       = $wpdb->prefix;

		// Le chiavi esterne non sono supportate da dbDelta: la cascata è gestita dal codice (vedi Snippets_Repository).
		dbDelta(
			"CREATE TABLE {$p}devvault_snippets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(190) NOT NULL,
  description TEXT NULL,
  code LONGTEXT NOT NULL,
  language VARCHAR(50) NOT NULL,
  is_favorite TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY  (id),
  KEY user_id (user_id)
) $charset;"
		);

		dbDelta(
			"CREATE TABLE {$p}devvault_tags (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  PRIMARY KEY  (id),
  UNIQUE KEY name (name)
) $charset;"
		);

		dbDelta(
			"CREATE TABLE {$p}devvault_snippet_tags (
  snippet_id BIGINT UNSIGNED NOT NULL,
  tag_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY  (snippet_id,tag_id),
  KEY tag_id (tag_id)
) $charset;"
		);
	}
}
