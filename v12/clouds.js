// V12 · V9's clouds (../v9/clouds.js), with `ht`: how high over them we are (1.5 is the top of the cloud).
// V9 · the sea of cloud from V8 (../v8/clouds.js), with something in it. head: a place in the clouds (x, how far off) and how
// high they heap up around it. poke: a dent where the cursor is. front() draws only the cloud nearer than the head, which
// goes over the portrait: that's how it can be down in there.
export function clouds(THREE, renderer) {
  const NS = 256, nd = new Uint8Array(NS * NS * 4), rnd = new Uint8Array(NS * NS).map(() => Math.random() * 256);
  for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) { const o = (y * NS + x) * 4; nd[o] = rnd[y * NS + x]; nd[o + 1] = rnd[((y - 239 + NS) % NS) * NS + (x - 37 + NS) % NS]; nd[o + 3] = 255; }
  const nt = new THREE.DataTexture(nd, NS, NS); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = nt.minFilter = THREE.LinearFilter; nt.needsUpdate = true;
  const U = { N: { value: nt }, res: { value: new THREE.Vector2() }, T: { value: 0 }, look: { value: new THREE.Vector2() }, bank: { value: 0 }, unit: { value: 1 }, head: { value: new THREE.Vector3(0, 8, 0) }, poke: { value: new THREE.Vector3(0, 8, 0) }, cut: { value: 99 }, ht: { value: 2.3 }, mid: { value: new THREE.Vector2() } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, transparent: true,
    vertexShader: 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      precision highp float; varying vec2 uv0;
      uniform sampler2D N; uniform vec2 res, look, mid; uniform float T, bank, unit, cut, ht; uniform vec3 head, poke;
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); vec2 u = i.xy + vec2(37.,239.)*i.z + f.xy; vec2 g = texture2D(N, (u+.5)/256.).yx; return mix(g.x, g.y, f.z); }
      float cloud(vec3 p, int oct){
        vec3 q = p*vec3(.46,1.05,.62); q.x += T*.5; float f = .5*n3(q); q = q*2.02 + vec3(0.,T*.03,0.); f += .25*n3(q); q *= 2.03; f += .125*n3(q);
        if (oct > 3) { q *= 2.01; f += .045*n3(q); q *= 2.02; f += .016*n3(q); }
        float big = n3(vec3(p.x*.13 + T*.081, 3.7, p.z*.13));
        vec2 h = (p.xz-head.xy)/vec2(1.7,1.5), k = (p.xz-poke.xy)/1.1;
        return clamp((-1.02 - p.y + 2.5*f + (big-.5)*1.7*(1.-.8*min(head.z,1.)*exp(-dot(h,h)*.4)) + head.z*exp(-dot(h,h)) - poke.z*exp(-dot(k,k)))*1.7, 0., 1.);
      }
      void main(){
        vec2 px = vec2(uv0.x, 1.-uv0.y)*res;
        vec2 p = (px-mid)/unit; p.y = -p.y;
        float c = cos(bank), s = sin(bank); p = mat2(c,-s,s,c)*p;
        vec3 ro = vec3(look.x*.3, ht + look.y*.15, 0.), rd = normalize(vec3(p.x, p.y - .08, 1.2));
        vec3 sun = normalize(vec3(.72, .34, .45));
        float h = rd.y, sd = clamp(dot(rd, sun), 0., 1.);
        vec3 hz = vec3(.80,.83,.90);
        vec3 col = mix(hz, vec3(.52,.72,.86), smoothstep(-.02,.13,h)); col = mix(col, vec3(.27,.56,.79), smoothstep(.06,.42,h)); col = mix(col, vec3(.60,.73,.92), smoothstep(.44,.66,h));   // past the top of the screen it turns into the page's own sky
        col += vec3(1.,.86,.62)*(.22*pow(sd,7.) + .4*pow(sd,60.));
        if (h < -.004) {
          float t = (1.5+min(head.z,.5)-ro.y)/h, end = min(min((-1.2-ro.y)/h, 46.), cut/rd.z); float a = 0.; vec3 acc = vec3(0.);
          t += .12*texture2D(N, (px+vec2(T*60.,0.))/256.).x*(1.+t*.1);
          for (int i = 0; i < 64; i++) {
            if (t > end || a > .985) break;
            vec3 q = ro + rd*t; float den = cloud(q, t < 14. ? 5 : 3);
            if (den > .01) {
              float dif = clamp((den - cloud(q + sun*.38, 3))/.6, 0., 1.);
              float up = smoothstep(-1.1, 1.1, q.y); vec3 lin = mix(vec3(.35,.49,.71), vec3(.66,.72,.86), up) + vec3(.40,.28,.23)*dif;
              vec3 k = mix(vec3(1.04), vec3(.86,.89,.95), den)*lin; k = mix(k, hz, 1.-exp(-.0011*t*t));
              float al = den*.5*(1.-smoothstep(36.,46.,t)*.6); acc += k*al*(1.-a); a += al*(1.-a);
            }
            t += max(.075, .034*t);
          }
          if (cut < 90.) { gl_FragColor = vec4(pow(clamp(acc/max(a,.001),0.,1.), vec3(1.04)), a); return; }
          col = mix(col, hz, .55*smoothstep(-.10,0.,h)); col = col*(1.-a) + acc;
        } else if (cut < 90.) { gl_FragColor = vec4(0.); return; } else col = mix(col, hz, .55*(1.-smoothstep(-.004,.09,h)));     // the haze carries on above the horizon
        gl_FragColor = vec4(pow(clamp(col,0.,1.), vec3(1.04)), 1.);
      }`,
  }));
  sky.frustumCulled = false;
  const scene = new THREE.Scene(), flat = new THREE.Camera(); scene.add(sky);
  return { U, draw() { U.cut.value = 99; renderer.render(scene, flat); }, front() { U.cut.value = U.head.value.y; renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, flat); } };
}
