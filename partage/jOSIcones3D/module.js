import * as e from "three";
import { RoundedBoxGeometry as t } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment as n } from "three/addons/environments/RoomEnvironment.js";
import { SVGLoader as r } from "three/addons/loaders/SVGLoader.js";
import { mergeGeometries as i } from "three/addons/utils/BufferGeometryUtils.js";
//#region \0rolldown/runtime.js
var a = Object.defineProperty, o = (e, t) => {
	let n = {};
	for (var r in e) a(n, r, {
		get: e[r],
		enumerable: !0
	});
	return t || a(n, Symbol.toStringTag, { value: "Module" }), n;
}, s = Math.PI, c = [
	.24,
	-.5,
	0
];
function l(e, t, n) {
	let { lathe: r, sphere: i, grp: a, at: o } = e;
	return a(r([
		[0, -1],
		[.07, -.86],
		[.22, -.55],
		[.42, -.18],
		[.56, .12],
		[.62, .4],
		[.58, .66],
		[.45, .86],
		[.25, .98],
		[0, 1.02]
	], t), o(i(.2, n), [
		0,
		.42,
		.52
	], [], [
		1,
		1,
		.55
	]));
}
function u(e, t, n = 2.2, r = 1.5) {
	let { extrude: i, rrect: a, forme: o, grp: s, at: c } = e, l = i(a(n, r, .5), .34, t, .12), u = o();
	return u.moveTo(0, 0), u.lineTo(.55, 0), u.lineTo(-.05, -.55), u.lineTo(0, 0), s(l, c(i(u, .34, t, .1), [
		-n / 2 + .6,
		-r / 2 - .12,
		0
	]));
}
var d = {
	"journal-tsoins": { objet: (e) => {
		let { P: t, forme: n, extrude: r, tube: i, sphere: a, grp: o, at: s } = e, c = (e, t) => [(e - 50) / 50, (50 - t) / 50], l = n();
		l.moveTo(...c(22, 12)), l.lineTo(...c(78, 12)), l.quadraticCurveTo(...c(56, 50), ...c(78, 88)), l.lineTo(...c(22, 88)), l.quadraticCurveTo(...c(44, 50), ...c(22, 12));
		let u = i(l.getSpacedPoints(90).slice(0, -1).map((e) => [
			e.x,
			e.y,
			0
		]), .085, t.corps(), !0), d = (e, i, a) => {
			let o = n();
			return o.moveTo(...c(...e)), o.lineTo(...c(...i)), o.lineTo(...c(...a)), o.lineTo(...c(...e)), r(o, .3, t.clair(), .04);
		};
		return o(u, s(d([38, 22], [62, 22], [50, 38]), [
			0,
			(c(0, 22)[1] + c(0, 38)[1]) / 2,
			0
		]), s(d([38, 78], [62, 78], [50, 62]), [
			0,
			(c(0, 78)[1] + c(0, 62)[1]) / 2,
			0
		]), a(.1, t.vivant()));
	} },
	notifs: { objet: (e) => {
		let { P: t, lathe: n, sphere: r, torus: i, grp: a, at: o } = e;
		return o(a(n([
			[0, 1.05],
			[.1, 1.04],
			[.17, .99],
			[.22, .88],
			[.27, .78],
			[.43, .67],
			[.52, .45],
			[.56, .15],
			[.6, -.15],
			[.7, -.36],
			[.84, -.48],
			[.87, -.56],
			[.8, -.6],
			[0, -.6]
		], t.corps()), o(i(.84, .05, t.clair()), [
			0,
			-.55,
			0
		], [
			s / 2,
			0,
			0
		]), o(r(.15, t.clair()), [
			0,
			-.72,
			0
		]), o(i(.12, .045, t.clair()), [
			0,
			1.12,
			0
		]), o(r(.19, t.vivant()), [
			.62,
			.72,
			.3
		])), [], [
			0,
			0,
			.22
		]);
	} },
	messages: { objet: (e) => {
		let { P: t, sphere: n, grp: r, at: i } = e;
		return r(u(e, t.corps()), i(n(.16, t.pale()), [
			-.55,
			0,
			.3
		]), i(n(.16, t.pale()), [
			0,
			0,
			.3
		]), i(n(.16, t.vivant()), [
			.55,
			0,
			.3
		]));
	} },
	proche: { objet: (e) => {
		let { P: t, sphere: n, tube: r, torus: i, grp: a, at: o } = e, c = t.corps(), l = t.clair(), u = t.clair(), d = [
			[
				-1,
				-.35,
				0
			],
			[
				1,
				-.3,
				-.1
			],
			[
				.05,
				-1.05,
				.1
			]
		];
		return a(...d.map((e) => r([[
			0,
			0,
			0
		], e], .07, c)), ...d.map((e) => o(n(.24, l), e)), n(.32, t.vivant()), ...[.62, .92].map((e) => o(i(e, .05, u, 1.3), [
			0,
			.1,
			0
		], [
			0,
			0,
			s / 2 - .65
		])));
	} },
	mappion: { objet: (e) => {
		let { P: t, sphere: n, torus: r, grp: i, at: a } = e, o = t.clair(), c = [
			a(r(1.005, .03, o), [], [
				s / 2,
				0,
				0
			]),
			a(r(1.005, .03, o), [], [
				0,
				.55,
				0
			]),
			a(r(1.005, .03, o), [], [
				0,
				-.55,
				0
			]),
			a(r(.866, .028, o), [
				0,
				.5,
				0
			], [
				s / 2,
				0,
				0
			]),
			a(r(.866, .028, o), [
				0,
				-.5,
				0
			], [
				s / 2,
				0,
				0
			])
		];
		return i(n(1, t.corps(), 64), ...c, a(l(e, t.vivant(), t.creux()), [
			.42,
			1.08,
			.45
		], [
			.2,
			0,
			-.25
		], .42));
	} },
	coord: { objet: (e) => {
		let { P: t, box: n, grp: r, at: i } = e;
		return r(i(u(e, t.clair(), 2, 1.35), [
			.55,
			.45,
			-.45
		], [
			0,
			s,
			0
		], .82), u(e, t.corps()), ...[.22, -.18].map((e, r) => i(n(r ? .9 : 1.35, .13, .08, .06, r ? t.vivant() : t.pale()), [
			-.12 - (r ? .22 : 0),
			e,
			.3
		])));
	} },
	trip: {
		taille: 2.5,
		objet: (e) => e.knot(.72, .24, 2, 3, e.M(9404367, {
			r: .18,
			m: .35,
			cc: 1,
			iri: 1
		}))
	},
	contacts: { objet: (e) => {
		let { P: t, sphere: n, lathe: r, torus: i, grp: a, at: o } = e, s = t.corps();
		return a(o(n(.5, s), [
			0,
			.62,
			0
		]), r([
			[0, -.95],
			[.88, -.95],
			[.93, -.8],
			[.88, -.45],
			[.65, -.15],
			[.35, -.02],
			[0, 0]
		], s), o(i(.5, .03, t.clair()), [
			0,
			.62,
			0
		], [
			0,
			0,
			0
		]), o(n(.14, t.vivant()), [
			.62,
			-.25,
			.5
		]));
	} },
	galerie: { objet: (e) => {
		let { P: t, box: n, sphere: r, extrude: i, forme: a, grp: o, at: s } = e, c = (e, t, n) => {
			let r = a();
			r.moveTo(...e[0]);
			for (let t of e.slice(1)) r.lineTo(...t);
			return r.lineTo(...e[0]), s(i(r, .08, t, .03), [
				n,
				-.3,
				.16
			]);
		};
		return o(n(2, 1.6, .16, .14, t.corps()), s(n(1.7, 1.3, .06, .08, t.creux()), [
			0,
			0,
			.08
		]), c([
			[-.6, 0],
			[0, .85],
			[.6, 0]
		], t.clair(), -.32), c([
			[-.5, 0],
			[0, .6],
			[.5, 0]
		], t.pale(), .42), s(r(.16, t.vivant()), [
			.45,
			.32,
			.18
		]));
	} },
	musique: { objet: (e) => {
		let { P: t, sphere: n, cyl: r, box: i, grp: a, at: o } = e, s = t.clair(), c = (e, t) => o(n(.3, s), [
			e,
			t,
			0
		], [
			0,
			0,
			-.45
		], [
			1.28,
			.95,
			.75
		]), l = (e, n, i) => o(r(.07, .07, i - n, t.pale()), [
			e,
			(n + i) / 2,
			0
		]);
		return a(c(-.55, -.7), c(.62, -.48), l(-.25, -.7, .85), l(.92, -.48, 1.05), o(i(1.3, .27, .16, .06, t.pale()), [
			.34,
			.93,
			0
		], [
			0,
			0,
			.14
		]));
	} },
	map: { objet: (e) => {
		let { P: t, box: n, tube: r, grp: i, at: a } = e, o = (e, t, r) => a(n(.82, 1.7, .06, .03, r), [
			e,
			0,
			0
		], [
			0,
			t,
			0
		]);
		return i(o(-.76, .38, t.corps()), o(0, -.38, t.clair()), o(.76, .38, t.corps()), r([
			[
				-1.05,
				-.5,
				.05
			],
			[
				-.55,
				-.1,
				.18
			],
			[
				0,
				.15,
				.06
			],
			[
				.45,
				.45,
				.18
			],
			[
				.95,
				.6,
				.05
			]
		], .05, t.vivant()), a(l(e, t.pale(), t.creux()), [
			.45,
			.62,
			.35
		], [
			.15,
			0,
			0
		], .38));
	} },
	autour: { objet: (e) => {
		let { P: t, torus: n, M: r, grp: i, at: a } = e, o = r(7985570, {
			r: .4,
			e: 7985570,
			ei: .5,
			op: .7
		});
		return i(l(e, t.clair(), t.vivant()), a(n(.42, .045, o), [
			0,
			-1.02,
			0
		], [
			s / 2,
			0,
			0
		]), a(n(.75, .035, o), [
			0,
			-1.02,
			0
		], [
			s / 2,
			0,
			0
		]));
	} },
	ambiances: { objet: (e) => {
		let { P: t, box: n, cyl: r, sphere: i, torus: a, grp: o, at: c } = e, l = t.vivant();
		return o(c(n(.8, 1.2, .7, .18, t.corps()), [
			-.7,
			0,
			0
		]), c(r(.34, .18, .2, t.creux()), [
			-.7,
			.05,
			.4
		], [
			s / 2,
			0,
			0
		]), c(i(.13, t.clair()), [
			-.7,
			.05,
			.48
		]), ...[
			.5,
			.82,
			1.14
		].map((e) => c(a(e, .055, l, 1.5), [
			-.55,
			.05,
			.2
		], [
			0,
			0,
			-.75
		])));
	} },
	sante: { objet: (e) => {
		let { P: t, extrude: n, forme: r, tube: i, grp: a, at: o } = e, c = r();
		return c.moveTo(5, 5), c.bezierCurveTo(5, 5, 4, 0, 0, 0), c.bezierCurveTo(-6, 0, -6, 7, -6, 7), c.bezierCurveTo(-6, 11, -3, 15.4, 5, 19), c.bezierCurveTo(12, 15.4, 16, 11, 16, 7), c.bezierCurveTo(16, 7, 16, 0, 10, 0), c.bezierCurveTo(7, 0, 5, 5, 5, 5), a(o(n(c, 5, t.clair(), 2.2), [], [
			0,
			0,
			s
		], .1), i([
			[
				-1.15,
				0,
				.42
			],
			[
				-.45,
				0,
				.42
			],
			[
				-.28,
				.32,
				.45
			],
			[
				-.08,
				-.38,
				.45
			],
			[
				.12,
				.2,
				.45
			],
			[
				.28,
				0,
				.42
			],
			[
				1.15,
				0,
				.42
			]
		], .045, t.vivant()));
	} },
	marketplace: { objet: (e) => {
		let { P: t, box: n, torus: r, grp: i, at: a } = e;
		return i(n(1.6, 1.45, .8, .16, t.corps()), a(n(1.62, .22, .82, .08, t.clair()), [
			0,
			.62,
			0
		]), a(r(.42, .075, t.pale(), s), [
			0,
			.72,
			0
		]));
	} },
	"reglages-app": { objet: (e) => {
		let { P: t, extrude: n, forme: r, trou: i, cyl: a, grp: o, at: c } = e, l = r(), u = .78;
		for (let e = 0; e < 9; e++) {
			let t = e / 9 * s * 2, n = s / 9, r = [
				[u, t - n * .62],
				[1, t - n * .34],
				[1, t + n * .34],
				[u, t + n * .62]
			].map(([e, t]) => [e * Math.cos(t), e * Math.sin(t)]);
			e === 0 ? l.moveTo(...r[0]) : l.lineTo(...r[0]);
			for (let e of r.slice(1)) l.lineTo(...e);
		}
		l.closePath();
		let d = i();
		return d.absarc(0, 0, .34, 0, s * 2, !0), l.holes.push(d), o(n(l, .36, t.corps(), .06), c(a(.5, .5, .2, t.clair()), [], [
			s / 2,
			0,
			0
		]));
	} }
}, f = /* @__PURE__ */ o({
	cageDe: () => y,
	creerRendu: () => A,
	faceAvant: () => T,
	glypheEnVolume: () => x,
	kit: () => p,
	solideDe: () => D
});
function p() {
	let n = (t, n = {}) => new e.MeshPhysicalMaterial({
		color: t,
		roughness: n.r ?? .38,
		metalness: n.m ?? .2,
		clearcoat: n.cc ?? .5,
		clearcoatRoughness: .35,
		transmission: n.t ?? 0,
		thickness: n.t ? .8 : 0,
		ior: 1.45,
		transparent: n.op != null,
		opacity: n.op ?? 1,
		emissive: n.e ?? 0,
		emissiveIntensity: n.ei ?? 0,
		iridescence: n.iri ?? 0,
		iridescenceIOR: 1.35,
		side: n.double ? e.DoubleSide : e.FrontSide
	}), r = {
		corps: () => n(4076888, {
			r: .34,
			m: .55,
			cc: .6
		}),
		clair: () => n(10852303, {
			r: .3,
			m: .25,
			cc: .8
		}),
		pale: () => n(14538474, {
			r: .32,
			m: .1,
			cc: .8
		}),
		creux: () => n(1446175, {
			r: .55,
			m: .3
		}),
		vivant: () => n(7985570, {
			r: .3,
			m: 0,
			e: 7985570,
			ei: .75,
			cc: .6
		}),
		verre: () => n(13221360, {
			r: .06,
			m: 0,
			t: .9,
			cc: 1,
			double: !0
		})
	}, i = (t, n) => new e.Mesh(t, n), a = (t) => t.map(([t, n]) => new e.Vector2(t, n)), o = (t) => t.map(([t, n, r]) => new e.Vector3(t, n, r || 0));
	return {
		THREE: e,
		M: n,
		P: r,
		mesh: i,
		lathe: (t, n, r = 72) => i(new e.LatheGeometry(a(t), r), n),
		sphere: (t, n, r = 48) => i(new e.SphereGeometry(t, r, Math.round(r / 2)), n),
		cyl: (t, n, r, a, o = 48) => i(new e.CylinderGeometry(t, n, r, o), a),
		cone: (t, n, r, a = 48) => i(new e.ConeGeometry(t, n, a), r),
		box: (e, n, r, a, o) => i(new t(e, n, r, 6, Math.min(a, e / 2, n / 2, r / 2) * .999), o),
		torus: (t, n, r, a = Math.PI * 2) => i(new e.TorusGeometry(t, n, 24, 96, a), r),
		knot: (t, n, r, a, o) => i(new e.TorusKnotGeometry(t, n, 220, 32, r, a), o),
		tube: (t, n, r, a = !1) => i(new e.TubeGeometry(new e.CatmullRomCurve3(o(t), a), 160, n, 20, a), r),
		extrude: (t, n, r, a = .06) => {
			let o = new e.ExtrudeGeometry(t, {
				depth: n,
				bevelEnabled: a > 0,
				bevelThickness: a,
				bevelSize: a,
				bevelSegments: 6,
				curveSegments: 48
			});
			return o.center(), i(o, r);
		},
		forme: () => new e.Shape(),
		trou: () => new e.Path(),
		rrect: (t, n, r) => {
			let i = new e.Shape(), a = -t / 2, o = -n / 2;
			return i.moveTo(a + r, o), i.lineTo(a + t - r, o), i.quadraticCurveTo(a + t, o, a + t, o + r), i.lineTo(a + t, o + n - r), i.quadraticCurveTo(a + t, o + n, a + t - r, o + n), i.lineTo(a + r, o + n), i.quadraticCurveTo(a, o + n, a, o + n - r), i.lineTo(a, o + r), i.quadraticCurveTo(a, o, a + r, o), i;
		},
		grp: (...t) => {
			let n = new e.Group();
			for (let e of t) e && n.add(e);
			return n;
		},
		at: (e, [t = 0, n = 0, r = 0] = [], [i = 0, a = 0, o = 0] = [], s = 1) => (e.position.set(t, n, r), e.rotation.set(i, a, o), Array.isArray(s) ? e.scale.set(...s) : e.scale.setScalar(s), e)
	};
}
var m = (t, n, r) => new e.Vector3(t, n, r);
function h(e, t, n, r = 0) {
	return Array.from({ length: e }, (i, a) => {
		let o = r + a / e * Math.PI * 2;
		return [
			Math.cos(o) * t,
			n,
			Math.sin(o) * t
		];
	});
}
var g = (e) => e.flatMap((t, n) => e.map((e, t) => t > n ? [n, t] : null).filter(Boolean));
function _(e, t = 0) {
	return e.map((n, r) => [r + t, (r + 1) % e.length + t]);
}
function v(e) {
	let t = [];
	for (let n of [-e, e]) for (let r of [-e, e]) for (let i of [-e, e]) t.push([
		n,
		r,
		i
	]);
	return {
		v: t,
		a: g(t).filter(([e, n]) => t[e].filter((e, r) => e !== t[n][r]).length === 1)
	};
}
function y(e) {
	let t = String(e || "").toLowerCase(), n = {
		pentagonal: 5,
		hexagonal: 6,
		hexagonale: 6,
		heptagonal: 7,
		heptagonale: 7,
		octogonal: 8,
		octogonale: 8,
		ennéagonal: 9,
		ennéagonale: 9
	}, r = (() => {
		let e = /(\d+) côtés/.exec(t);
		if (e) return +e[1];
		for (let [e, r] of Object.entries(n)) if (t.includes(e)) return r;
		return 0;
	})();
	if (t.startsWith("cube")) return v(.72);
	if (t.startsWith("tétraèdre")) {
		let e = [
			[
				1,
				1,
				1
			],
			[
				1,
				-1,
				-1
			],
			[
				-1,
				1,
				-1
			],
			[
				-1,
				-1,
				1
			]
		].map((e) => e.map((e) => e * .62));
		return {
			v: e,
			a: g(e)
		};
	}
	if (t.startsWith("icosaèdre")) {
		let e = (1 + Math.sqrt(5)) / 2, t = .55, n = [
			[
				-1,
				e,
				0
			],
			[
				1,
				e,
				0
			],
			[
				-1,
				-e,
				0
			],
			[
				1,
				-e,
				0
			],
			[
				0,
				-1,
				e
			],
			[
				0,
				1,
				e
			],
			[
				0,
				-1,
				-e
			],
			[
				0,
				1,
				-e
			],
			[
				e,
				0,
				-1
			],
			[
				e,
				0,
				1
			],
			[
				-e,
				0,
				-1
			],
			[
				-e,
				0,
				1
			]
		].map((e) => e.map((e) => e * t)), r = (e, t) => Math.hypot(...n[e].map((e, r) => e - n[t][r]));
		return {
			v: n,
			a: g(n).filter(([e, n]) => r(e, n) < 2.1 * t)
		};
	}
	if (t.startsWith("tesseract") || t.startsWith("penteract")) {
		let e = t.startsWith("penteract") ? [
			.78,
			.5,
			.25
		] : [.78, .4], n = [], r = [];
		return e.forEach((e, t) => {
			let i = v(e), a = n.length;
			if (n.push(...i.v), r.push(...i.a.map(([e, t]) => [e + a, t + a])), t) for (let e = 0; e < 8; e++) r.push([a - 8 + e, a + e]);
		}), {
			v: n,
			a: r
		};
	}
	if (t.startsWith("simplexe")) {
		let e = y("tétraèdre");
		e.v = e.v.map((e) => e.map((e) => e * 1.25)), e.v.push([
			0,
			0,
			0
		]);
		for (let t = 0; t < 4; t++) e.a.push([t, 4]);
		return e;
	}
	if (t.startsWith("hypersphère")) return {
		v: [],
		a: [],
		o: [
			[
				.95,
				"x",
				0
			],
			[
				.95,
				"y",
				0
			],
			[
				.95,
				"z",
				0
			],
			[
				.55,
				"y",
				.52
			],
			[
				.55,
				"y",
				-.52
			]
		]
	};
	if (t.startsWith("cylindre")) {
		let e = h(6, .7, .62), t = h(6, .7, -.62);
		return {
			v: [...e, ...t],
			a: e.map((e, t) => [t, t + 6]),
			o: [[
				.7,
				"y",
				.62
			], [
				.7,
				"y",
				-.62
			]]
		};
	}
	if (t.startsWith("pyramide")) {
		let e = h(4, .85, -.55, Math.PI / 4);
		return {
			v: [...e, [
				0,
				.8,
				0
			]],
			a: [..._(e), ...e.map((e, t) => [t, 4])]
		};
	}
	if (t.startsWith("prisme") && r) {
		let e = h(r, .74, .6), t = h(r, .74, -.6);
		return {
			v: [...e, ...t],
			a: [
				..._(e),
				..._(t, r),
				...e.map((e, t) => [t, t + r])
			]
		};
	}
	if (t.startsWith("bipyramide") && r) {
		let e = h(r, .78, 0);
		return {
			v: [
				...e,
				[
					0,
					.95,
					0
				],
				[
					0,
					-.95,
					0
				]
			],
			a: [..._(e), ...e.flatMap((e, t) => [[t, r], [t, r + 1]])]
		};
	}
	let i = [
		[
			.95,
			0,
			0
		],
		[
			-.95,
			0,
			0
		],
		[
			0,
			.95,
			0
		],
		[
			0,
			-.95,
			0
		],
		[
			0,
			0,
			.95
		],
		[
			0,
			0,
			-.95
		]
	];
	return {
		v: i,
		a: g(i).filter(([e, t]) => e % 2 != 0 || t !== e + 1)
	};
}
function b(t, n, r, i) {
	let a = m(...t), o = m(...n), s = o.clone().sub(a), c = s.length(), l = new e.Mesh(new e.CylinderGeometry(r, r, c, 14), i);
	return l.position.copy(a).add(o).multiplyScalar(.5), l.quaternion.setFromUnitVectors(m(0, 1, 0), s.normalize()), l;
}
function x(e, t, n, i) {
	let { THREE: a } = e, o = new a.Group(), s = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\"><g fill=\"none\" stroke=\"#ffffff\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\">" + t + "</g></svg>", c;
	try {
		c = new r().parse(s);
	} catch {
		return o;
	}
	for (let e of c.paths) {
		let t = e.userData && e.userData.style || {};
		if (t.fill && t.fill !== "none" && t.fill !== "transparent") for (let t of r.createShapes(e)) {
			let e = new a.ExtrudeGeometry(t, {
				depth: 7,
				bevelEnabled: !0,
				bevelThickness: 1.2,
				bevelSize: .8,
				bevelSegments: 3
			});
			e.translate(0, 0, -3.5), o.add(new a.Mesh(e, i));
		}
		if (t.stroke && t.stroke !== "none") {
			let r = Math.max(1.6, (parseFloat(t.strokeWidth) || 7) * .48);
			for (let t of e.subPaths) {
				let e = t.getPoints(36);
				if (e.length < 2) continue;
				let i = t.autoClose || e[0].distanceTo(e[e.length - 1]) < .6, s = (i && e[0].distanceTo(e[e.length - 1]) < .6 ? e.slice(0, -1) : e).map((e) => m(e.x, e.y, 0));
				if (s.length < 2) continue;
				let c = new a.CatmullRomCurve3(s, i, "catmullrom", .02);
				if (o.add(new a.Mesh(new a.TubeGeometry(c, Math.min(240, s.length * 4), r, 10, i), n)), !i) for (let e of [s[0], s[s.length - 1]]) {
					let t = new a.Mesh(new a.SphereGeometry(r, 12, 8), n);
					t.position.copy(e), o.add(t);
				}
			}
		}
	}
	let l = 1.1 / 100;
	o.scale.set(l, -.011000000000000001, l), o.position.set(-50 * l, 50 * l, 0);
	let u = new a.Group();
	return u.add(o), u;
}
var S = m(0, 0, 1);
function C(e) {
	let t = e.attributes.position, n = [];
	for (let e = 0; e + 2 < t.count; e += 3) {
		let r = m(t.getX(e), t.getY(e), t.getZ(e)), i = m(t.getX(e + 1), t.getY(e + 1), t.getZ(e + 1)), a = m(t.getX(e + 2), t.getY(e + 2), t.getZ(e + 2)), o = i.clone().sub(r).cross(a.clone().sub(r));
		o.lengthSq() < 1e-12 || n.push({
			a: r,
			b: i,
			c: a,
			n: o.normalize()
		});
	}
	return n;
}
function w(t, n = S) {
	let r = t.index ? t.toNonIndexed() : t, i = n.clone().normalize(), a = C(r).reduce((e, t) => !e || t.n.dot(i) > e.n.dot(i) ? t : e, null);
	return a && r.applyQuaternion(new e.Quaternion().setFromUnitVectors(a.n, S)), r.computeVertexNormals(), r;
}
function T(t) {
	let n = C(t).filter((e) => Math.abs(e.n.z) > .995);
	if (!n.length) return null;
	let r = Math.max(...n.map((e) => Math.min(e.a.z, e.b.z, e.c.z))), i = n.filter((e) => Math.min(e.a.z, e.b.z, e.c.z) > r - .01), a = (e) => ((Math.round(e * 1e3) + 0) / 1e3).toFixed(3), o = (e) => a(e.x) + "," + a(e.y), s = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map();
	for (let e of i) for (let [t, n] of [
		[e.a, e.b],
		[e.b, e.c],
		[e.c, e.a]
	]) {
		let e = [o(t), o(n)].sort().join("|");
		s.set(e, s.get(e) || {
			n: 0,
			u: t,
			w: n
		}), s.get(e).n++, c.set(o(t), t), c.set(o(n), n);
	}
	let l = [...c.values()], u = l.reduce((e, t) => e.add(t), m(0, 0, 0)).multiplyScalar(1 / l.length), d = Infinity;
	for (let { n: t, u: n, w: r } of s.values()) {
		if (t !== 1) continue;
		let i = new e.Vector2(r.x - n.x, r.y - n.y), a = new e.Vector2(u.x - n.x, u.y - n.y), o = Math.max(0, Math.min(1, a.dot(i) / Math.max(1e-9, i.lengthSq())));
		d = Math.min(d, Math.hypot(u.x - (n.x + i.x * o), u.y - (n.y + i.y * o)));
	}
	return {
		c: u,
		z: Math.max(...l.map((e) => e.z)),
		r: isFinite(d) ? d : .5
	};
}
var E = (e) => (e.rotateX(Math.PI / 2), e);
function D(t) {
	let n = String(t || "").toLowerCase(), r = {
		pentagonal: 5,
		hexagonal: 6,
		hexagonale: 6,
		heptagonal: 7,
		heptagonale: 7,
		octogonal: 8,
		octogonale: 8,
		ennéagonal: 9,
		ennéagonale: 9
	}, a = (() => {
		let e = /(\d+) côtés/.exec(n);
		if (e) return +e[1];
		for (let [e, t] of Object.entries(r)) if (n.includes(e)) return t;
		return 0;
	})();
	if (n.startsWith("cube")) return { corps: w(new e.BoxGeometry(1.5, 1.5, 1.5)) };
	if (n.startsWith("tétraèdre")) return { corps: w(new e.TetrahedronGeometry(1.25)) };
	if (n.startsWith("icosaèdre")) return { corps: w(new e.IcosahedronGeometry(1.1)) };
	if (n.startsWith("tesseract") || n.startsWith("penteract")) {
		let t = n.startsWith("penteract") ? [.95, .5] : [.8];
		return {
			verre: w(new e.BoxGeometry(1.6, 1.6, 1.6)),
			interieur: t.map((t) => w(new e.BoxGeometry(t, t, t)))
		};
	}
	if (n.startsWith("simplexe")) return {
		verre: w(new e.TetrahedronGeometry(1.35)),
		interieur: [w(new e.TetrahedronGeometry(.55))]
	};
	if (n.startsWith("hypersphère")) {
		let t = .72, n = [];
		for (let r = 0; r <= 40; r++) {
			let i = -Math.PI / 2 + r / 40 * (Math.asin(t) + Math.PI / 2);
			n.push(new e.Vector2(Math.cos(i), Math.sin(i)));
		}
		n.push(new e.Vector2(0, t));
		let r = E(new e.LatheGeometry(n, 64)).toNonIndexed();
		return r.computeVertexNormals(), {
			corps: r,
			anneau: !0
		};
	}
	if (n.startsWith("cylindre")) return { corps: w(E(new e.CylinderGeometry(.85, .85, 1.3, 48)).toNonIndexed(), S) };
	if (n.startsWith("pyramide")) return { corps: w(new e.ConeGeometry(1.05, 1.4, 4)) };
	if (n.startsWith("prisme") && a) return { corps: w(E(new e.CylinderGeometry(.9, .9, 1.2, a)).toNonIndexed(), S) };
	if (n.startsWith("bipyramide") && a) {
		let t = new e.ConeGeometry(.95, .95, a).toNonIndexed();
		t.translate(0, .475, 0);
		let n = t.clone();
		return n.rotateX(Math.PI), { corps: w(i([t, n])) };
	}
	return { corps: w(new e.OctahedronGeometry(1.15)) };
}
function O(t, n, r, i = .024) {
	let a = new e.EdgesGeometry(n, 18).attributes.position, o = [];
	for (let e = 0; e + 1 < a.count; e += 2) o.push(b([
		a.getX(e),
		a.getY(e),
		a.getZ(e)
	], [
		a.getX(e + 1),
		a.getY(e + 1),
		a.getZ(e + 1)
	], i, r));
	return o;
}
function k(t, n, r) {
	let { P: i, M: a, grp: o, at: s } = t, c = D(n), l = i.clair(), u = [];
	if (c.corps) {
		let n = new e.MeshPhysicalMaterial({
			color: 4076888,
			roughness: .32,
			metalness: .55,
			clearcoat: .6,
			clearcoatRoughness: .35,
			flatShading: !c.anneau,
			side: c.anneau ? e.DoubleSide : e.FrontSide
		});
		u.push(new e.Mesh(c.corps, n), ...O(t, c.corps, l));
	}
	if (c.verre) {
		u.push(new e.Mesh(c.verre, a(10852303, {
			r: .15,
			m: 0,
			op: .16,
			cc: 1
		})), ...O(t, c.verre, l, .026));
		for (let n of c.interieur || []) {
			let r = new e.MeshPhysicalMaterial({
				color: 4076888,
				roughness: .32,
				metalness: .55,
				clearcoat: .6,
				flatShading: !0
			});
			u.push(new e.Mesh(n, r), ...O(t, n, l, .018));
		}
	}
	let d = T(c.corps || c.verre);
	if (r && d) {
		let e = x(t, r, i.pale(), i.vivant()), n = d.r * 2 * .8 / 1.1;
		u.push(s(e, [
			d.c.x,
			d.c.y,
			d.z + .02
		], [], n));
	}
	return o(...u);
}
function A({ cote: t = 192, doc: r = globalThis.document } = {}) {
	let i = r.createElement("canvas"), a = new e.WebGLRenderer({
		canvas: i,
		antialias: !0,
		alpha: !0,
		preserveDrawingBuffer: !0,
		powerPreference: "low-power"
	});
	a.setPixelRatio(1), a.setSize(t, t, !1), a.setClearColor(0, 0), a.outputColorSpace = e.SRGBColorSpace, a.toneMapping = e.ACESFilmicToneMapping, a.toneMappingExposure = 1.15;
	let o = new e.PMREMGenerator(a).fromScene(new n(), .04).texture, s = new e.Scene();
	s.environment = o, s.environmentIntensity = .45, s.add(new e.HemisphereLight(15261951, 1709094, .7));
	let l = new e.DirectionalLight(16775423, 2);
	l.position.set(-2.6, 4, 5.5), s.add(l);
	let u = new e.DirectionalLight(10852303, 3.2);
	u.position.set(3.5, 2.5, -4), s.add(u);
	let f = new e.DirectionalLight(8022696, .8);
	f.position.set(-1, -3, 2), s.add(f);
	let m = new e.PerspectiveCamera(26, 1, .1, 60);
	m.position.set(0, 0, 7), m.lookAt(0, 0, 0);
	let h = /* @__PURE__ */ new Map(), g = /* @__PURE__ */ new Map(), _ = p();
	function v(t) {
		if (h.has(t)) return h.get(t);
		let n = g.get(t), r = d[t] || (n ? {
			objet: (e) => k(e, n.forme, n.glyphe),
			taille: 2.05,
			pose: [
				.26,
				-.42,
				0
			]
		} : null);
		if (!r) return null;
		let i = r.objet(_), a = new e.Group(), o = new e.Group();
		a.add(i), a.updateMatrixWorld(!0);
		let s = new e.Box3().setFromObject(a), c = s.getSize(new e.Vector3()), l = s.getCenter(new e.Vector3());
		i.position.sub(l), a.scale.setScalar((r.taille || 2.35) / Math.max(c.x, c.y, c.z * .9)), o.add(a);
		let u = {
			pivot: o,
			def: r
		};
		return h.set(t, u), u;
	}
	function y(e, t = null, { rx: n = 0, ry: r = 0 } = {}) {
		let o = v(e);
		if (!o) return !1;
		let l = o.def.pose || c;
		return o.pivot.rotation.set(l[0] + n, l[1] + r, l[2] || 0, "YXZ"), s.add(o.pivot), a.render(s, m), s.remove(o.pivot), t && (t.clearRect(0, 0, t.canvas.width, t.canvas.height), t.drawImage(i, 0, 0, t.canvas.width, t.canvas.height)), !0;
	}
	function b(e, t, n) {
		return g.has(e) || g.set(e, {
			forme: t,
			glyphe: n
		}), e;
	}
	return {
		dessiner: y,
		ajouterForme: b,
		ids: () => Object.keys(d),
		canvas: i,
		fin() {
			for (let { pivot: e } of h.values()) e.traverse((e) => {
				e.geometry && e.geometry.dispose(), e.material && e.material.dispose();
			});
			h.clear(), a.dispose();
		}
	};
}
//#endregion
//#region src/app/icones-3d/vivantes.js
function j(e, t, { frottement: n = 3.2, rappel: r = 9, attente: i = 1.4 } = {}) {
	let a = { ...e };
	a.ry += a.vy * t, a.rx += a.vx * t;
	let o = Math.exp(-n * t);
	if (a.vy *= o, a.vx *= o, a.repos = (a.repos || 0) + t, Math.abs(a.vy) < .25 && Math.abs(a.vx) < .25 && a.repos > i) {
		let e = Math.PI * 2;
		a.ry = (a.ry % e + e + Math.PI) % e - Math.PI;
		let n = 1 - Math.exp(-r * t);
		a.ry -= a.ry * n, a.rx -= a.rx * n, a.vy = 0, a.vx = 0;
	}
	return a.fini = Math.abs(a.ry) < .002 && Math.abs(a.rx) < .002 && a.vy === 0 && a.vx === 0, a.fini && (a.ry = 0, a.rx = 0), a;
}
var M = (e) => {
	let t = 2166136261;
	for (let n = 0; n < e.length; n++) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619) >>> 0;
	return t.toString(36);
};
function N({ W: e = globalThis.window, charger: t = () => Promise.resolve().then(() => f), densite: n = () => Math.min(2.5, e && e.devicePixelRatio || 2) } = {}) {
	let r = e.document, i = null, a = null, o = 0, s = 0, c = 0, l = /* @__PURE__ */ new Set(), u = /* @__PURE__ */ new WeakMap();
	async function d(e) {
		return i && e <= o ? i : ((!a || e > o) && (o = Math.max(o, e), a = t().then((e) => (i && i.fin(), i = e.creerRendu({
			cote: o,
			doc: r
		}), i))), a);
	}
	function p(e) {
		let t = u.get(e);
		if (t && i) try {
			i.dessiner(t.id, t.ctx, {
				rx: t.rx,
				ry: t.ry
			});
		} catch {}
	}
	function m(t) {
		s = 0;
		let n = !1;
		for (let e of l) {
			let r = u.get(e);
			if (!r || !e.isConnected) {
				l.delete(e);
				continue;
			}
			if (r.doigt) {
				n = !0;
				continue;
			}
			let i = Math.min(.05, Math.max(.001, (t - (r.t || t)) / 1e3));
			r.t = t, Object.assign(r, j(r, i)), p(e), r.fini ? l.delete(e) : n = !0;
		}
		n && (s = e.requestAnimationFrame(m));
	}
	let h = () => {
		s ||= e.requestAnimationFrame(m);
	};
	function g(e) {
		let t = 0, n = 0, r = 0, i = 0, a = !1, o = null, s = null;
		e.addEventListener("pointerdown", (c) => {
			let l = u.get(e);
			l && (t = c.clientX, n = c.clientY, r = l.ry, i = l.rx, a = !1, s = c.pointerId, o = {
				x: c.clientX,
				y: c.clientY,
				t: c.timeStamp
			}, l.vy = 0, l.vx = 0);
		}), e.addEventListener("pointermove", (c) => {
			let d = u.get(e);
			if (!d || c.pointerId !== s) return;
			let f = c.clientX - t, m = c.clientY - n;
			if (!a) {
				if (Math.abs(f) < 7 || Math.abs(f) < Math.abs(m)) return;
				a = !0, d.doigt = !0, l.add(e);
				try {
					e.setPointerCapture(c.pointerId);
				} catch {}
			}
			let h = e.clientWidth || 60;
			d.ry = r + f / h * 2.6, d.rx = Math.max(-.9, Math.min(.9, i + m / h * 1.6));
			let g = Math.max(1, c.timeStamp - o.t) / 1e3;
			d.vy = (c.clientX - o.x) / h * 2.6 / g, d.vx = (c.clientY - o.y) / h * 1.6 / g, o = {
				x: c.clientX,
				y: c.clientY,
				t: c.timeStamp
			}, d.repos = 0, p(e), c.preventDefault();
		});
		let d = (t) => {
			let n = u.get(e);
			n && t.pointerId === s && (s = null, n.doigt = !1, a && (c = Date.now() + 400, n.vy = Math.max(-14, Math.min(14, n.vy)), n.vx = Math.max(-8, Math.min(8, n.vx)), n.t = 0, n.repos = 0, l.add(e), h()));
		};
		e.addEventListener("pointerup", d), e.addEventListener("pointercancel", d);
	}
	e.addEventListener("click", (e) => {
		Date.now() < c && e.target && e.target.closest && e.target.closest("[data-3d-vivant]") && (e.stopPropagation(), e.preventDefault());
	}, !0);
	async function _(t) {
		if (!t || !e.WebGLRenderingContext) return 0;
		let i = [...t.querySelectorAll(".px-ic > svg[data-3d], .px-ic > svg[data-3d-forme]")];
		if (!i.length) return 0;
		let a = Math.max(...i.map((e) => e.parentNode.clientWidth || 62)), s;
		try {
			s = await d(Math.round(a * n()));
		} catch {
			return 0;
		}
		let c = 0;
		for (let e of i) {
			if (!e.isConnected) continue;
			let t = e.getAttribute("data-3d");
			if (!t) {
				let n = e.getAttribute("data-3d-forme"), r = e.querySelector("[data-glyphe]"), i = r ? r.innerHTML : "";
				if (!s.ajouterForme) continue;
				t = s.ajouterForme("f|" + n + "|" + M(i), n, i);
			}
			let n = e.parentNode, i = r.createElement("canvas");
			i.width = i.height = o, i.className = "px-3d", i.setAttribute("data-3d-vivant", t), i.setAttribute("aria-hidden", "true"), i.style.cssText = "width:100%;height:100%;display:block;max-width:100%";
			let a = i.getContext("2d");
			a && (u.set(i, {
				id: t,
				ctx: a,
				rx: 0,
				ry: 0,
				vx: 0,
				vy: 0
			}), s.dessiner(t, a) && (n.replaceChild(i, e), g(i), c++));
		}
		return c;
	}
	async function v(e, { id: t = null, forme: n = null, glyphe: i = "" } = {}) {
		if (!e) return null;
		let a = r.createElement("span");
		a.className = "px-ic px-ic-3d", a.style.cssText = "display:block;width:100%;height:100%";
		let o = r.createElementNS("http://www.w3.org/2000/svg", "svg");
		if (o.setAttribute("viewBox", "0 0 100 100"), t) o.setAttribute("data-3d", t);
		else {
			o.setAttribute("data-3d-forme", n || "Octaèdre");
			let e = r.createElementNS("http://www.w3.org/2000/svg", "g");
			e.setAttribute("data-glyphe", "1"), e.innerHTML = i || "", o.appendChild(e);
		}
		return a.appendChild(o), e.appendChild(a), await _(e), a.querySelector("canvas");
	}
	return {
		hydrater: _,
		monter: v,
		actives: () => l.size
	};
}
//#endregion
//#region src/app/icones-3d/bion.js
var P = {
	creerRendu: A,
	cageDe: y,
	glypheEnVolume: x,
	kit: p
}, F = null, I = () => F ||= N({
	W: window,
	charger: async () => P
}), L = {
	monter: (e, t) => I().monter(e, t),
	hydrater: (e) => I().hydrater(e),
	creerRendu: A,
	cageDe: y,
	physique: j,
	POSE: c,
	modeles: () => Object.keys(d),
	FORMES: [
		"Octaèdre",
		"Cube",
		"Tesseract",
		"Penteract",
		"Hypersphère 4D",
		"Simplexe 4D",
		"Tétraèdre",
		"Icosaèdre",
		"Cylindre",
		"Pyramide carrée",
		"Prisme hexagonal",
		"Bipyramide hexagonale"
	]
};
typeof window < "u" && (window.jOSIcones3D = L);
//#endregion
export { L as default };
