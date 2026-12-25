/* Draws the visitor's roof, the panels that fit on it, and the sun. Plain SVG, no library.
   Feet everywhere: x is east, y is north, z is up. We look at the house from the south-west. */
( function () {
	'use strict';
	const EDGE = 3, PW = 3.8, DEPTH = 7.2, GAP = 2.6, TILT = 15 * Math.PI / 180, LAT = 31.5 * Math.PI / 180;
	const WALL = 11, RAIL = 2.4, STAIR = { w: 8, d: 9, h: 8 };
	const TURN = 27 * Math.PI / 180, LOOK = 38 * Math.PI / 180;

	/* The same sums as dhoop_size() in the plugin. tests/cases.json checks both. */
	function size( units, width, length, set ) {
		const cols = Math.max( 0, Math.floor( ( width - 2 * EDGE ) / PW + 1e-9 ) ), rows = Math.max( 0, Math.floor( ( length - 2 * EDGE + GAP ) / ( DEPTH + GAP ) + 1e-9 ) ), cells = [];
		for ( let r = 0; r < rows; r++ ) {
			for ( let c = 0; c < cols; c++ ) {
				const x = EDGE + c * PW, y = EDGE + r * ( DEPTH + GAP );
				if ( x + PW <= width - 10 || y + DEPTH <= length - 11 ) cells.push( [ x, y ] );
			}
		}
		const need = Math.ceil( units / ( set.yield * 30 * set.watt / 1000 ) - 1e-9 ), n = Math.min( need, cells.length );
		return { need, fit: cells.length, n, kw: Math.round( n * set.watt / 100 ) / 10, units: Math.round( n * set.watt / 1000 * set.yield * 30 / 10 ) * 10, cells: cells.slice( 0, n ) };
	}
	function sentence( s, units, w ) {
		if ( ! s.n ) return w.none;
		const f = ( n ) => n.toLocaleString( 'en-US' );
		return ( s.need > s.fit ? w.part : w.all ).replace( '%1$s', f( s.units ) ).replace( '%2$s', f( units ) );
	}

	/* Where the sun is: a unit vector to it. Hour 12 is when it is highest. */
	function sunAt( hour, season ) {
		const h = ( hour - 12 ) * 15 * Math.PI / 180, d = season * 23.4 * Math.PI / 180;
		return [ -Math.cos( d ) * Math.sin( h ), Math.cos( LAT ) * Math.sin( d ) - Math.sin( LAT ) * Math.cos( d ) * Math.cos( h ), Math.sin( LAT ) * Math.sin( d ) + Math.cos( LAT ) * Math.cos( d ) * Math.cos( h ) ];
	}
	/* Clear-sky strength, 0 to about 1 (Meinel's rule: weaker when the light crosses more air). */
	const strength = ( up ) => ( up > 0.02 ? 1.353 * Math.pow( 0.7, Math.pow( 1 / up, 0.678 ) ) : 0 );

	/* Does the line from p to the sun pass through a box? */
	function blocked( p, s, b ) {
		let near = 0, far = 1e9;
		for ( let i = 0; i < 3; i++ ) {
			if ( Math.abs( s[ i ] ) < 1e-6 ) { if ( p[ i ] < b[ i ] || p[ i ] > b[ i + 3 ] ) return false; continue; }
			let a = ( b[ i ] - p[ i ] ) / s[ i ], c = ( b[ i + 3 ] - p[ i ] ) / s[ i ];
			if ( a > c ) [ a, c ] = [ c, a ];
			near = Math.max( near, a ); far = Math.min( far, c );
			if ( near > far ) return false;
		}
		return far > 0.01;
	}
	function hull( pts ) {
		pts = pts.slice().sort( ( a, b ) => a[ 0 ] - b[ 0 ] || a[ 1 ] - b[ 1 ] );
		const half = ( list ) => { const o = []; for ( const p of list ) { while ( o.length > 1 && ( o[ o.length - 1 ][ 0 ] - o[ o.length - 2 ][ 0 ] ) * ( p[ 1 ] - o[ o.length - 2 ][ 1 ] ) - ( o[ o.length - 1 ][ 1 ] - o[ o.length - 2 ][ 1 ] ) * ( p[ 0 ] - o[ o.length - 2 ][ 0 ] ) <= 0 ) o.pop(); o.push( p ); } o.pop(); return o; };
		return half( pts ).concat( half( pts.reverse() ) );
	}

	const mix = ( a, b, t ) => a.map( ( v, i ) => Math.round( v + ( b[ i ] - v ) * Math.max( 0, Math.min( 1, t ) ) ) );
	const rgb = ( c ) => `rgb(${ c.join() })`;
	const PLASTER = [ [ 158, 168, 182 ], [ 255, 250, 240 ] ], CELL = [ [ 26, 40, 72 ], [ 38, 96, 196 ] ], DULL = [ 92, 104, 126 ], WARM = [ 255, 190, 120 ];
	const flat = ( x, y, z ) => [ x * Math.cos( TURN ) - y * Math.sin( TURN ), -( ( x * Math.sin( TURN ) + y * Math.cos( TURN ) ) * Math.sin( LOOK ) + z * Math.cos( LOOK ) ) ];
	const NS = 'http://www.w3.org/2000/svg';

	function start( root ) {
		const set = JSON.parse( root.dataset.dhoop ), scene = root.querySelector( '.dhoop-scene' ), svg = root.querySelector( '.dhoop-svg' );
		const input = ( k ) => root.querySelector( `[name=dhoop_${ k }]` ), time = root.querySelector( '[data-hour]' );
		const read = ( k, lo, hi, was ) => { const v = parseInt( input( k ).value, 10 ); return v >= lo && v <= hi ? v : was; };
		let now = { units: 600, width: 30, length: 45 }, s, W, L, season = -1, parts, box;
		scene.hidden = false;

		const add = ( tag, attrs, to = svg ) => { const e = document.createElementNS( NS, tag ); for ( const k in attrs ) e.setAttribute( k, attrs[ k ] ); to.appendChild( e ); return e; };
		const pts = ( list ) => list.map( ( p ) => flat( ...p ).map( ( v ) => v.toFixed( 2 ) ).join() ).join( ' ' );
		const face = ( list, normal, tone, to ) => { const e = add( 'polygon', { points: pts( list ) }, to ); parts.faces.push( [ e, normal, tone || PLASTER ] ); return e; };
		/* the two sides and the top of a box that we can see */
		function block( x, y, z, w, d, h, tone, to ) {
			face( [ [ x, y + d, z ], [ x, y, z ], [ x, y, z + h ], [ x, y + d, z + h ] ], [ -1, 0, 0 ], tone, to );
			face( [ [ x, y, z ], [ x + w, y, z ], [ x + w, y, z + h ], [ x, y, z + h ] ], [ 0, -1, 0 ], tone, to );
			face( [ [ x, y, z + h ], [ x + w, y, z + h ], [ x + w, y + d, z + h ], [ x, y + d, z + h ] ], [ 0, 0, 1 ], tone, to );
		}

		/* Everything that changes with the size of the roof. */
		function build() {
			svg.textContent = '';
			parts = { faces: [], panels: [], shades: [] };
			const Z = WALL, t = 0.6, defs = add( 'defs', {} ), clip = add( 'clipPath', { id: 'dhoop-roof' }, defs );
			add( 'polygon', { points: pts( [ [ 0, 0, Z ], [ W, 0, Z ], [ W, L, Z ], [ 0, L, Z ] ] ) }, clip );
			const sky = add( 'linearGradient', { id: 'dhoop-sky', x1: 0, y1: 0, x2: 0, y2: 1 }, defs ); parts.sky = [ add( 'stop', { offset: 0 }, sky ), add( 'stop', { offset: 1 }, sky ) ];
			const c = [ flat( 0, 0, 0 ), flat( W, 0, 0 ), flat( 0, L, Z ), flat( W, L, Z + STAIR.h + 5 ) ], m = Math.max( W, L ) * 0.05 + 2.5;
			box = [ c[ 2 ][ 0 ] - m, c[ 3 ][ 1 ] - m - 2, c[ 1 ][ 0 ] - c[ 2 ][ 0 ] + 2 * m, c[ 0 ][ 1 ] - c[ 3 ][ 1 ] + 2 * m + 2 ];
			const want = 1.42, have = box[ 2 ] / box[ 3 ]; // one shape for every roof, so the page does not jump
			if ( have < want ) { const w = box[ 3 ] * want; box[ 0 ] -= ( w - box[ 2 ] ) / 2; box[ 2 ] = w; } else { const h = box[ 2 ] / want; box[ 1 ] -= h - box[ 3 ]; box[ 3 ] = h; }
			svg.setAttribute( 'viewBox', box.map( ( v ) => v.toFixed( 1 ) ).join( ' ' ) );
			add( 'rect', { x: box[ 0 ], y: box[ 1 ], width: box[ 2 ], height: box[ 3 ], fill: 'url(#dhoop-sky)' } );
			parts.halo = add( 'circle', { r: box[ 3 ] * 0.11, fill: '#FFC21A', opacity: 0.22 } );
			parts.sun = add( 'circle', { r: box[ 3 ] * 0.055, fill: '#FFC21A' } );
			const horizon = flat( 0, L * 0.6, 0 )[ 1 ];
			parts.ground = add( 'rect', { x: box[ 0 ], y: horizon, width: box[ 2 ], height: box[ 1 ] + box[ 3 ] - horizon } );
			parts.cast = add( 'polygon', { fill: '#1B2B45', opacity: 0.2 } );
			// the house
			face( [ [ 0, L, 0 ], [ 0, 0, 0 ], [ 0, 0, Z ], [ 0, L, Z ] ], [ -1, 0, 0 ] );
			face( [ [ 0, 0, 0 ], [ W, 0, 0 ], [ W, 0, Z ], [ 0, 0, Z ] ], [ 0, -1, 0 ] );
			const south = ( x, z, w, h, fill ) => add( 'polygon', { points: pts( [ [ x, 0, z ], [ x + w, 0, z ], [ x + w, 0, z + h ], [ x, 0, z + h ] ] ), fill } );
			const west = ( y, z, d, h, fill ) => add( 'polygon', { points: pts( [ [ 0, y, z ], [ 0, y + d, z ], [ 0, y + d, z + h ], [ 0, y, z + h ] ] ), fill } );
			south( W * 0.42, 0, 3.6, 7.4, '#17408B' ); south( W * 0.42 + 2.8, 3.4, 0.4, 0.8, '#FFC21A' );
			for ( const x of [ W * 0.12, W * 0.7 ] ) { south( x - 0.3, 3.1, 5.6, 4.6, '#fff' ); south( x, 3.4, 5, 4, '#3E5B7E' ); south( x + 2.35, 3.4, 0.3, 4, '#fff' ); }
			for ( let y = L * 0.14; y < L - 7; y += Math.max( 12, L * 0.28 ) ) { west( y - 0.3, 3.1, 5.6, 4.6, '#fff' ); west( y, 3.4, 5, 4, '#3E5B7E' ); }
			face( [ [ 0, 0, Z ], [ W, 0, Z ], [ W, L, Z ], [ 0, L, Z ] ], [ 0, 0, 1 ], [ [ 150, 156, 164 ], [ 232, 226, 214 ] ] );
			// far walls, shadows on the roof, then panels and the stair room from back to front
			block( 0, L - t, Z, W, t, RAIL ); block( W - t, 0, Z, t, L, RAIL );
			parts.shadeBox = add( 'g', { 'clip-path': 'url(#dhoop-roof)', fill: '#1B2B45', opacity: 0.34 } );
			const sx = W - t - STAIR.w, sy = L - t - STAIR.d;
			parts.boxes = [ [ 0, 0, Z, W, t, Z + RAIL ], [ W - t, 0, Z, W, L, Z + RAIL ], [ 0, 0, Z, t, L, Z + RAIL ], [ sx, sy, Z, W, L, Z + STAIR.h ], [ sx + 2, sy + 2.5, Z + STAIR.h, sx + 6, sy + 6.5, Z + STAIR.h + 4.6 ] ];
			parts.shades = parts.boxes.map( () => add( 'polygon', {}, parts.shadeBox ) );
			const list = s.cells.map( ( [ x, y ], i ) => ( { far: x * Math.sin( TURN ) + ( y + DEPTH / 2 ) * Math.cos( TURN ), draw: () => panel( x + 0.1, y, i ) } ) );
			list.push( { far: sx * Math.sin( TURN ) + ( sy + STAIR.d / 2 ) * Math.cos( TURN ), draw: () => stair( sx, sy ) } );
			list.sort( ( a, b ) => b.far - a.far ).forEach( ( o ) => o.draw() );
			block( 0, 0, Z, t, L, RAIL ); block( 0, 0, Z, W, t, RAIL );
		}
		function stair( x, y ) {
			const Z = WALL;
			block( x, y, Z, STAIR.w, STAIR.d, STAIR.h );
			add( 'polygon', { points: pts( [ [ x + 2.4, y, Z ], [ x + 5.4, y, Z ], [ x + 5.4, y, Z + 6.4 ], [ x + 2.4, y, Z + 6.4 ] ] ), fill: '#6E4B2A' } );
			// the water tank on top
			const a = flat( x + 4, y + 4.5, Z + STAIR.h ), h = 4.4 * Math.cos( LOOK ), r = 2.3, e = r * Math.sin( LOOK );
			parts.tank = add( 'path', { d: `M${ a[ 0 ] - r } ${ a[ 1 ] - h }v${ h }a${ r } ${ e } 0 0 0 ${ 2 * r } 0v${ -h }Z` } );
			parts.lid = add( 'ellipse', { cx: a[ 0 ], cy: a[ 1 ] - h, rx: r, ry: e } );
		}
		function panel( x, y, i ) {
			const g = add( 'g', { class: 'dhoop-p', style: `--i:${ i }` } ), Z = WALL + 1, w = PW - 0.2, up = DEPTH * Math.tan( TILT ), at = ( u, v ) => [ x + u * w, y + v * DEPTH, Z + v * up ];
			for ( const u of [ 0.12, 0.88 ] ) { const a = flat( ...at( u, 0.96 ) ), b = flat( x + u * w, y + 0.96 * DEPTH, WALL ); add( 'line', { x1: a[ 0 ], y1: a[ 1 ], x2: b[ 0 ], y2: b[ 1 ], stroke: '#8A94A0', 'stroke-width': 0.22 }, g ); }
			const e = add( 'polygon', { points: pts( [ at( 0, 0 ), at( 1, 0 ), at( 1, 1 ), at( 0, 1 ) ] ), stroke: '#E9EEF4', 'stroke-width': 0.24, 'stroke-linejoin': 'round' }, g );
			let d = ''; const seg = ( a, b ) => { a = flat( ...a ); b = flat( ...b ); d += `M${ a[ 0 ].toFixed( 2 ) } ${ a[ 1 ].toFixed( 2 ) }L${ b[ 0 ].toFixed( 2 ) } ${ b[ 1 ].toFixed( 2 ) }`; };
			for ( const v of [ 0.25, 0.5, 0.75 ] ) seg( at( 0, v ), at( 1, v ) ); for ( const u of [ 1 / 3, 2 / 3 ] ) seg( at( u, 0 ), at( u, 1 ) );
			add( 'path', { d, stroke: '#fff', 'stroke-opacity': 0.28, 'stroke-width': 0.11, fill: 'none' }, g );
			parts.panels.push( [ e, [ [ 0.2, 0.15 ], [ 0.8, 0.15 ], [ 0.5, 0.5 ], [ 0.2, 0.85 ], [ 0.8, 0.85 ] ].map( ( [ u, v ] ) => at( u, v ) ) ] );
		}

		/* Everything that changes with the sun. */
		function light() {
			const hour = Number( time.value ), v = sunAt( hour, season ), up = Math.max( v[ 2 ], 0.03 ), k = strength( v[ 2 ] ), low = 1 - Math.min( 1, v[ 2 ] / 0.5 );
			for ( const [ e, n, tone ] of parts.faces ) { const lit = Math.max( 0, n[ 0 ] * v[ 0 ] + n[ 1 ] * v[ 1 ] + n[ 2 ] * v[ 2 ] ); e.setAttribute( 'fill', rgb( mix( mix( tone[ 0 ], tone[ 1 ], 0.25 + lit * 1.05 ), WARM, lit > 0 ? low * 0.28 : 0 ) ) ); }
			parts.boxes.forEach( ( b, i ) => {
				const z = b[ 5 ] - WALL, z0 = b[ 2 ] - WALL, cast = [];
				for ( const x of [ b[ 0 ], b[ 3 ] ] ) for ( const y of [ b[ 1 ], b[ 4 ] ] ) for ( const h of [ z0, z ] ) cast.push( [ x - v[ 0 ] / up * h, y - v[ 1 ] / up * h ] );
				parts.shades[ i ].setAttribute( 'points', pts( hull( cast ).map( ( p ) => [ p[ 0 ], p[ 1 ], WALL ] ) ) );
			} );
			const g = []; for ( const x of [ 0, W ] ) for ( const y of [ 0, L ] ) for ( const h of [ 0, WALL + RAIL ] ) g.push( [ x - v[ 0 ] / up * Math.min( h, h * 9 * up ), y - v[ 1 ] / up * Math.min( h, h * 9 * up ) ] );
			parts.cast.setAttribute( 'points', pts( hull( g ).map( ( p ) => [ p[ 0 ], p[ 1 ], 0 ] ) ) );
			const lit = Math.max( 0, -Math.sin( TILT ) * v[ 1 ] + Math.cos( TILT ) * v[ 2 ] ); let kw = 0;
			for ( const [ e, spots ] of parts.panels ) {
				const open = spots.filter( ( p ) => ! parts.boxes.some( ( b ) => blocked( p, v, b ) ) ).length / spots.length;
				kw += set.watt / 1000 * lit * k * open;
				e.setAttribute( 'fill', rgb( mix( DULL, mix( CELL[ 0 ], CELL[ 1 ], lit ), open ) ) );
			}
			if ( parts.tank ) { parts.tank.setAttribute( 'fill', rgb( mix( [ 58, 112, 160 ], [ 122, 186, 232 ], up ) ) ); parts.lid.setAttribute( 'fill', rgb( mix( [ 90, 150, 196 ], [ 186, 224, 248 ], up ) ) ); }
			// the sun rises in the east, on the right, because we look north
			const span = ( hour - time.min ) / ( time.max - time.min ), x = box[ 0 ] + box[ 2 ] * ( 0.93 - span * 0.86 ), y = box[ 1 ] + box[ 3 ] * ( 0.34 - Math.sin( span * Math.PI ) * 0.24 );
			for ( const e of [ parts.sun, parts.halo ] ) { e.setAttribute( 'cx', x ); e.setAttribute( 'cy', y ); }
			parts.sky[ 0 ].setAttribute( 'stop-color', rgb( mix( [ 142, 196, 236 ], [ 124, 150, 196 ], low ) ) ); parts.sky[ 1 ].setAttribute( 'stop-color', rgb( mix( [ 233, 245, 252 ], [ 255, 214, 170 ], low ) ) );
			parts.ground.setAttribute( 'fill', rgb( mix( [ 214, 216, 196 ], [ 196, 178, 158 ], low ) ) );
			root.querySelector( '[data-now]' ).textContent = `${ kw.toFixed( 1 ) } kW`;
			const mins = Math.round( hour * 60 / 6 ) * 6, h = Math.floor( mins / 60 ), clock = `${ ( h + 11 ) % 12 + 1 }:${ String( mins % 60 ).padStart( 2, '0' ) } ${ h < 12 ? 'am' : 'pm' }`;
			root.querySelector( '[data-clock]' ).textContent = `at ${ clock }, clear sky`;
			time.setAttribute( 'aria-valuetext', `${ clock }, ${ kw.toFixed( 1 ) } kW` );
		}

		function change() {
			now = { units: read( 'units', 50, 5000, now.units ), width: read( 'width', 12, 120, now.width ), length: read( 'length', 12, 120, now.length ) };
			W = now.width; L = now.length; s = size( now.units, W, L, set );
			root.querySelector( '[data-panels]' ).textContent = set.words.panels.replace( '%d', s.n );
			root.querySelector( '[data-size]' ).textContent = set.words.size.replace( '%s', s.kw );
			root.querySelector( '[data-says]' ).textContent = sentence( s, now.units, set.words );
			build(); light();
		}
		function month( value ) {
			season = value;
			root.querySelectorAll( '[data-season]' ).forEach( ( b ) => b.setAttribute( 'aria-pressed', String( Number( b.dataset.season ) === value ) ) );
			time.min = value < 0 ? 7.3 : 5.5; time.max = value < 0 ? 16.7 : 18.5;
			light();
		}
		let frame = 0; const soon = () => { cancelAnimationFrame( frame ); frame = requestAnimationFrame( light ); };
		[ 'units', 'width', 'length' ].forEach( ( k ) => input( k ).addEventListener( 'input', change ) );
		time.addEventListener( 'input', () => { play = false; soon(); } );
		root.querySelectorAll( '[data-season]' ).forEach( ( b ) => b.addEventListener( 'click', () => { play = false; month( Number( b.dataset.season ) ); } ) );
		// the sun itself can be dragged; up and down still scrolls the page
		svg.addEventListener( 'pointerdown', ( e ) => { play = false; svg.setPointerCapture( e.pointerId ); drag( e ); } );
		svg.addEventListener( 'pointermove', ( e ) => { if ( svg.hasPointerCapture( e.pointerId ) ) drag( e ); } );
		function drag( e ) { const r = svg.getBoundingClientRect(), f = Math.max( 0, Math.min( 1, ( 0.93 - ( e.clientX - r.left ) / r.width ) / 0.86 ) ); time.value = Number( time.min ) + f * ( time.max - time.min ); soon(); }

		let play = false;
		change(); month( -1 );
		// one short morning when the drawing first comes into view
		if ( ! matchMedia( '(prefers-reduced-motion: reduce)' ).matches && 'IntersectionObserver' in window ) {
			new IntersectionObserver( ( [ e ], o ) => {
				if ( ! e.isIntersecting ) return;
				o.disconnect(); play = true; const from = performance.now();
				( function step( t ) { if ( ! play ) return; const f = Math.min( 1, Math.max( 0, t - from ) / 2600 ); time.value = 8 + ( 1 - Math.pow( 1 - f, 3 ) ) * 3.4; light(); if ( f < 1 ) requestAnimationFrame( step ); else play = false; } )( from );
			}, { threshold: 0.4 } ).observe( svg );
		}
	}

	if ( typeof module !== 'undefined' ) module.exports = { size, sunAt, strength, blocked };
	else {
		window.dhoopRoof = start;
		document.querySelectorAll( '.dhoop[data-dhoop]' ).forEach( start );
	}
} )();
