// Cahaya yang tembus sebagian ke dalam benda (subsurface scattering): daun menyala saat matahari di belakangnya,
// kulit memerah di batas gelap-terang, telinga dan jari. Hidup hanya di mutu HD dan Ultra lewat uTbs.
import * as THREE from 'three';
const INTI={
  // urat dan bagian daun yang gelap lebih tebal, jadi lebih sedikit meneruskan cahaya
  daun:`vec3 tembus(vec3 c,vec3 L,vec3 N,vec3 V,vec3 k){ float m=pow(clamp(dot(-V,normalize(L+N*.22)),0.,1.),4.), tipis=smoothstep(.03,.26,dot(k,vec3(.3,.6,.1))); return c*k*vec3(1.2,1.5,.22)*(m*2.1+.09)*mix(.12,1.,tipis)*vTb; }`,
  kulit:`vec3 tembus(vec3 c,vec3 L,vec3 N,vec3 V,vec3 k){ if(vTb<.02)return vec3(0.); float n=dot(N,L), tepi=smoothstep(-.5,-.02,n)*(1.-smoothstep(.02,.42,n)), tipis=smoothstep(.55,.95,vTb), m=pow(clamp(dot(-V,L)*.5+.5,0.,1.),3.)*smoothstep(.35,-.35,n); return c*sqrt(k)*(vec3(.33,.10,.055)*tepi*min(1.,vTb*2.)+vec3(1.15,.20,.07)*m*tipis); }` };
// kulit memakai bayangan yang diundur beberapa senti, supaya telinga dan jari tidak menggelapkan dirinya sendiri
const TEBAL=.075/419;
export function tembus(s,jenis,nilai){ const kulit=jenis==='kulit';
  s.vertexShader=s.vertexShader.replace('void main() {',(kulit?'attribute float dg;':'')+'varying float vTb;\nvoid main() {').replace('#include <begin_vertex>',`vTb=${kulit?'dg':nilai||'1.'};\n#include <begin_vertex>`);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_toon_pars_fragment>',THREE.ShaderChunk.lights_toon_pars_fragment.replace('void RE_Direct_Toon',`varying float vTb; vec3 cMts; bool pMts=false;\n${INTI[jenis]}\nvoid RE_Direct_Toon`).replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );','reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n if(uTbs>.5)reflectedLight.directDiffuse+=tembus(pMts?cMts:directLight.color,directLight.direction,geometryNormal,geometryViewDir,material.diffuseColor)*RECIPROCAL_PI;'));
  if(kulit)s.fragmentShader=s.fragmentShader.replace('directLight.color*=sinar(vWp);',`directLight.color*=sinar(vWp); pMts=true; cMts=directLight.color;
    #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
    if(uTbs>.5&&vTb>.02&&receiveShadow)cMts*=getShadow( directionalShadowMap[ i ], directionalLightShadows[ i ].shadowMapSize, directionalLightShadows[ i ].shadowIntensity, directionalLightShadows[ i ].shadowBias-${TEBAL.toFixed(7)}, directionalLightShadows[ i ].shadowRadius, vDirectionalShadowCoord[ i ] );
    #endif`); }
// tandai titik kulit pada badan: .5 kulit biasa, 1 bagian tipis (telinga dan jari)
export function tandaiKulit(g,warna,telinga=.128){ const K=g.attributes.color,P=g.attributes.position,d=new Float32Array(K.count),l=warna.map(w=>new THREE.Color(w)); for(let i=0;i<K.count;i++){ if(!l.some(c=>Math.abs(K.getX(i)-c.r)+Math.abs(K.getY(i)-c.g)+Math.abs(K.getZ(i)-c.b)<2e-3))continue; const x=Math.abs(P.getX(i)),y=P.getY(i); d[i]=(y>1.45&&x>telinga)||(y<.745&&x>.12&&y>.6)?1:.5; } g.setAttribute('dg',new THREE.BufferAttribute(d,1)); return g; }
