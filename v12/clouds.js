// V12 · the sky: bright blue with soft white clouds all round us, near ones and far ones. Nothing here is a picture, so it never repeats.
// Three layers of cloud, each drifting at its own speed while its edges slowly curl and dissolve. The sun is up on the right: every
// cloud is darker where there's more of it between that point and the sun. `ht` is how high we are (3.22 at the top, 1.72 at the work):
// going down, the clouds grow and pass upwards, the near ones faster. At the top, the clouds keep clear of the words.
export function clouds(THREE, renderer) {
  const U = { res: { value: new THREE.Vector2() }, T: { value: 0 }, look: { value: new THREE.Vector2() }, bank: { value: 0 }, ht: { value: 3.22 }, tall: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false,
    vertexShader: 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      precision highp float; varying vec2 uv0; uniform vec2 res, look; uniform float T, bank, ht, tall;
      vec2 g2(vec2 i){ vec3 p = fract(vec3(i.xyx)*vec3(.1031,.1030,.0973)); p += dot(p, p.yzx+33.33); return fract((p.xx+p.yz)*p.zy)*2.-1.; }
      float n2(vec2 p){ vec2 i = floor(p), f = p-i, u = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(g2(i),f), dot(g2(i+vec2(1,0)),f-vec2(1,0)), u.x), mix(dot(g2(i+vec2(0,1)),f-vec2(0,1)), dot(g2(i+vec2(1,1)),f-vec2(1,1)), u.x), u.y); }
      const mat2 R = mat2(.80,.60,-.60,.80);
      // how much cloud there is at p: big soft shapes, heaped with rounder ones, with wisps at the edges. Each size turns over at its own pace
      float cloud(vec2 p, float seed, int oct){
        p += seed; p += .34*vec2(n2(p*1.1+vec2(T*.018,3.)), n2(p*1.1+vec2(9.,T*.015)));
        float f = .62*n2(p*.9), a = .40; vec2 q = R*p*1.9;
        for (int i = 0; i < 6; i++) { if (i >= oct) break; float v = n2(q + float(i)*vec2(T*.013,-T*.017)); f += a*(i < 3 ? abs(v)*1.7-.36 : v); q = R*q*2.07+4.7; a *= .53; }
        return f;
      }
      float at(vec2 s, vec2 c, vec2 r){ vec2 d = (s-c)/r; return exp(-dot(d,d)); }
      // one layer, over what's behind it
      vec3 layer(vec3 back, vec2 p, float seed, float more, float soft, float thick, vec3 shade, float haze, int oct){
        float d = cloud(p, seed, oct) + more; if (d < 0.) return back;
        vec2 sun = vec2(.55,.83); float over = 0.;
        for (int i = 1; i < 6; i++) { float k = float(i); over += max(0., cloud(p + sun*(.022*k+.012*k*k), seed, 3) + more)*(.55+.18*k); }
        float light = exp(-over*.62), body = smoothstep(0., .8, d);
        vec3 c = mix(shade, vec3(1.,.997,.99), clamp(light*1.12 - body*.10 + .10, 0., 1.));
        return mix(back, mix(c, back, haze), smoothstep(0., soft, d)*thick);
      }
      void main(){
        vec2 px = vec2(uv0.x, 1.-uv0.y)*res, s = px/vec2(res.x, res.y/1.5);      // (the canvas is one and a half screens tall)
        float down = clamp((3.22-ht)/1.5, 0., 1.), top = 1.-smoothstep(0., .45, down);
        vec2 p = (px - vec2(res.x*.5, res.y/3.))/(res.y/1.5); p.y = -p.y; float c = cos(bank), n = sin(bank); p = mat2(c,-n,n,c)*p;
        vec3 col = mix(vec3(.215,.490,.790), vec3(.50,.745,.940), smoothstep(-.05, 1.15, s.y)); col += vec3(.10,.09,.05)*at(s, vec2(.92,-.05), vec2(.55,.6));
        // where the clouds gather, and where they keep away from the words
        float near = mix(.40*at(s, vec2(.99,.12), vec2(.20,.24)) + .40*at(s, vec2(.06,.90), vec2(.32,.24)) + .34*at(s, vec2(.56,1.00), vec2(.26,.16)) + .10*at(s, vec2(1.02,.72), vec2(.16,.16)) + .30*at(s, vec2(.02,.10), vec2(.20,.22))
                       - .42*at(s, vec2(.22,.51), vec2(.24,.14)) - .42*at(s, vec2(.81,.51), vec2(.20,.13)) - .46*at(s, vec2(.50,.20), vec2(.34,.17)) - .34*at(s, vec2(.82,.89), vec2(.20,.09)) - .30*at(s, vec2(.97,.58), vec2(.07,.24)) - .16*at(s, vec2(.50,.55), vec2(.24,.22)),
                       .34*at(s, vec2(.10,.12), vec2(.5,.16)) + .34*at(s, vec2(.60,.80), vec2(.6,.10)) - .22*at(s, vec2(.4,.90), vec2(.8,.05)) + .12*at(s, vec2(.85,.62), vec2(.3,.16)) - .34*at(s, vec2(.5,.47), vec2(.62,.22)) - .2*at(s, vec2(.6,.24), vec2(.5,.08)), tall);
        near *= top;
        float grow = 1.+down*.55;
        col = layer(col, (p/(1.+down*.12) - look*.010 + vec2(T*.0045, -down*.30))*vec2(2.3,3.5), 31.7, .05 + near*.45, .80, .60, vec3(.80,.87,.95), .30, 6);
        col = layer(col, (p/(1.+down*.30) - look*.022 + vec2(T*.0085, -down*.62))*vec2(1.75,2.25), 7.3, .05 + near*1.0, .46, .92, vec3(.745,.835,.935), .10, 6);
        col = layer(col, (p/grow - look*.045 + vec2(T*.0150, -down*1.15))*vec2(1.05,1.30), 58.1, -.06 + near*1.35, .36, 1., vec3(.725,.815,.92), 0., 6);
        col += (fract(sin(dot(px, vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
        gl_FragColor = vec4(clamp(col,0.,1.), 1.);
      }`,
  }));
  sky.frustumCulled = false;
  const scene = new THREE.Scene(), flat = new THREE.Camera(); scene.add(sky);
  return { U, draw() { renderer.render(scene, flat); } };
}
