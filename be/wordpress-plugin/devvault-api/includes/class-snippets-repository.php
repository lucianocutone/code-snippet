<?php
declare(strict_types=1);

namespace DevVault;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Accesso ai dati: tutte le query sono filtrate per user_id.
 */
class Snippets_Repository {

	private static function t( string $name ): string {
		global $wpdb;
		return $wpdb->prefix . 'devvault_' . $name;
	}

	/** @return array{q:string,tag:string,language:string,favorite:bool} */
	public static function filters_from_request( \WP_REST_Request $request ): array {
		return array(
			'q'        => trim( (string) $request->get_param( 'q' ) ),
			'tag'      => self::sanitize_tag( (string) $request->get_param( 'tag' ) ),
			'language' => self::sanitize_language( (string) $request->get_param( 'language' ) ),
			'favorite' => filter_var( $request->get_param( 'favorite' ), FILTER_VALIDATE_BOOLEAN ),
		);
	}

	public static function sanitize_tag( string $tag ): string {
		$tag = sanitize_text_field( $tag );
		$tag = str_replace( ',', ' ', $tag );
		return mb_substr( mb_strtolower( trim( $tag ) ), 0, 100 );
	}

	public static function sanitize_language( string $language ): string {
		return substr( (string) preg_replace( '/[^a-z0-9+#._-]/', '', strtolower( trim( $language ) ) ), 0, 50 );
	}

	/** @return array<int,array<string,mixed>> */
	public static function find_all( int $user_id, array $filters = array() ): array {
		global $wpdb;
		$s  = self::t( 'snippets' );
		$st = self::t( 'snippet_tags' );
		$tg = self::t( 'tags' );

		$where  = array( 's.user_id = %d' );
		$params = array( $user_id );

		if ( ! empty( $filters['q'] ) ) {
			$like     = '%' . $wpdb->esc_like( $filters['q'] ) . '%';
			$where[]  = "(s.title LIKE %s OR s.description LIKE %s OR s.code LIKE %s
				OR EXISTS (SELECT 1 FROM $st x JOIN $tg y ON y.id = x.tag_id WHERE x.snippet_id = s.id AND y.name LIKE %s))";
			array_push( $params, $like, $like, $like, $like );
		}
		if ( ! empty( $filters['tag'] ) ) {
			$where[]  = "EXISTS (SELECT 1 FROM $st x JOIN $tg y ON y.id = x.tag_id WHERE x.snippet_id = s.id AND y.name = %s)";
			$params[] = $filters['tag'];
		}
		if ( ! empty( $filters['language'] ) ) {
			$where[]  = 's.language = %s';
			$params[] = $filters['language'];
		}
		if ( ! empty( $filters['favorite'] ) ) {
			$where[] = 's.is_favorite = 1';
		}

		$sql = "SELECT s.*, (SELECT GROUP_CONCAT(y.name ORDER BY y.name SEPARATOR ',') FROM $st x JOIN $tg y ON y.id = x.tag_id WHERE x.snippet_id = s.id) AS tag_list
			FROM $s s WHERE " . implode( ' AND ', $where ) . ' ORDER BY s.updated_at DESC, s.id DESC';

		$rows = $wpdb->get_results( $wpdb->prepare( $sql, $params ), ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared
		return array_map( array( self::class, 'hydrate' ), $rows ?: array() );
	}

	/** @return array<string,mixed>|null */
	public static function find( int $user_id, int $id ): ?array {
		global $wpdb;
		$s  = self::t( 'snippets' );
		$st = self::t( 'snippet_tags' );
		$tg = self::t( 'tags' );

		$row = $wpdb->get_row(
			$wpdb->prepare(
				"SELECT s.*, (SELECT GROUP_CONCAT(y.name ORDER BY y.name SEPARATOR ',') FROM $st x JOIN $tg y ON y.id = x.tag_id WHERE x.snippet_id = s.id) AS tag_list
				FROM $s s WHERE s.id = %d AND s.user_id = %d", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
				$id,
				$user_id
			),
			ARRAY_A
		);
		return $row ? self::hydrate( $row ) : null;
	}

	/** @param array<string,mixed> $row */
	private static function hydrate( array $row ): array {
		return array(
			'id'          => (int) $row['id'],
			'title'       => (string) $row['title'],
			'description' => $row['description'] ?? '',
			'code'        => (string) $row['code'],
			'language'    => (string) $row['language'],
			'is_favorite' => (bool) $row['is_favorite'],
			'created_at'  => (string) $row['created_at'],
			'updated_at'  => (string) $row['updated_at'],
			'tags'        => $row['tag_list'] ? explode( ',', (string) $row['tag_list'] ) : array(),
		);
	}

	/**
	 * @param array{title:string,description:string,code:string,language:string,is_favorite:bool,tags:string[]} $data
	 */
	public static function create( int $user_id, array $data ): int {
		global $wpdb;
		$wpdb->insert(
			self::t( 'snippets' ),
			array(
				'user_id'     => $user_id,
				'title'       => $data['title'],
				'description' => $data['description'],
				'code'        => $data['code'],
				'language'    => $data['language'],
				'is_favorite' => $data['is_favorite'] ? 1 : 0,
			),
			array( '%d', '%s', '%s', '%s', '%s', '%d' )
		);
		$id = (int) $wpdb->insert_id;
		self::sync_tags( $id, $data['tags'] );
		return $id;
	}

	/** @param array{title:string,description:string,code:string,language:string,is_favorite:bool,tags:string[]} $data */
	public static function update( int $user_id, int $id, array $data ): bool {
		global $wpdb;
		if ( ! self::find( $user_id, $id ) ) {
			return false;
		}
		$wpdb->update(
			self::t( 'snippets' ),
			array(
				'title'       => $data['title'],
				'description' => $data['description'],
				'code'        => $data['code'],
				'language'    => $data['language'],
				'is_favorite' => $data['is_favorite'] ? 1 : 0,
				'updated_at'  => current_time( 'mysql' ),
			),
			array(
				'id'      => $id,
				'user_id' => $user_id,
			),
			array( '%s', '%s', '%s', '%s', '%d', '%s' ),
			array( '%d', '%d' )
		);
		self::sync_tags( $id, $data['tags'] );
		return true;
	}

	public static function delete( int $user_id, int $id ): bool {
		global $wpdb;
		if ( ! self::find( $user_id, $id ) ) {
			return false;
		}
		$wpdb->delete( self::t( 'snippet_tags' ), array( 'snippet_id' => $id ), array( '%d' ) );
		$wpdb->delete(
			self::t( 'snippets' ),
			array(
				'id'      => $id,
				'user_id' => $user_id,
			),
			array( '%d', '%d' )
		);
		return true;
	}

	public static function delete_all_for_user( int $user_id ): void {
		foreach ( self::find_all( $user_id ) as $snippet ) {
			self::delete( $user_id, $snippet['id'] );
		}
	}

	public static function toggle_favorite( int $user_id, int $id ): bool {
		global $wpdb;
		$s = self::t( 'snippets' );
		$n = $wpdb->query(
			$wpdb->prepare( "UPDATE $s SET is_favorite = 1 - is_favorite WHERE id = %d AND user_id = %d", $id, $user_id ) // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		);
		return (bool) $n;
	}

	/** @param string[] $tags */
	private static function sync_tags( int $snippet_id, array $tags ): void {
		global $wpdb;
		$st = self::t( 'snippet_tags' );
		$tg = self::t( 'tags' );

		$wpdb->delete( $st, array( 'snippet_id' => $snippet_id ), array( '%d' ) );

		$names = array_values( array_unique( array_filter( array_map( array( self::class, 'sanitize_tag' ), $tags ) ) ) );
		foreach ( $names as $name ) {
			$wpdb->query( $wpdb->prepare( "INSERT IGNORE INTO $tg (name) VALUES (%s)", $name ) ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
			$tag_id = (int) $wpdb->get_var( $wpdb->prepare( "SELECT id FROM $tg WHERE name = %s", $name ) ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
			if ( $tag_id ) {
				$wpdb->query( $wpdb->prepare( "INSERT IGNORE INTO $st (snippet_id, tag_id) VALUES (%d, %d)", $snippet_id, $tag_id ) ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
			}
		}
	}

	/** @return array<int,array{name:string,count:int}> */
	public static function tag_counts( int $user_id ): array {
		global $wpdb;
		$s  = self::t( 'snippets' );
		$st = self::t( 'snippet_tags' );
		$tg = self::t( 'tags' );

		$rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT t.name AS name, COUNT(*) AS count FROM $tg t
				JOIN $st st ON st.tag_id = t.id JOIN $s s ON s.id = st.snippet_id
				WHERE s.user_id = %d GROUP BY t.id, t.name ORDER BY t.name", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
				$user_id
			),
			ARRAY_A
		);
		return array_map(
			static fn( array $r ): array => array(
				'name'  => (string) $r['name'],
				'count' => (int) $r['count'],
			),
			$rows ?: array()
		);
	}
}
