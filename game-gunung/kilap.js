// Kilau cahaya (specular highlight) bergaya ilustrasi: bercak terang bertepi agak tegas di logam, kaca, batu, dan benda basah.
// Berlaku untuk matahari, bulan, senter, dan api unggun. Hidup hanya di mutu HD dan Ultra lewat uTbs.
import * as THREE from 'three';
// nilai: rumus GLSL 0..1 seberapa mengilap; tajam: makin besar makin kecil bercaknya
export function kilap(s,nilai,tajam='48.',atribut=false){ if(atribut)s.vertexShader=s.vertexShader.replace('void main() {','attribute float kl;varying float vKl;\nvoid main() {').replace('#include <begin_vertex>','vKl=kl;\n#include <begin_vertex>');
  s.fragmentShader=s.fragmentShader.replace('#include <lights_toon_pars_fragment>',THREE.ShaderChunk.lights_toon_pars_fragment).replace('void RE_Direct_Toon',`${atribut?'varying float vKl;':''}float gKl=0.;\nvoid RE_Direct_Toon`)
    .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  if(uTbs>.5&&gKl>.01){ float nl=dot(geometryNormal,directLight.direction); if(nl>0.){ float h=pow(max(dot(geometryNormal,normalize(directLight.direction+geometryViewDir)),0.),${tajam}); reflectedLight.directDiffuse+=directLight.color*mix(smoothstep(.32,.55,h)*.20+h*.07,h*.09,gLm)*gKl*smoothstep(0.,.12,nl); } }`)
    .replace('vec3 geometryPosition = - vViewPosition;',`gKl=clamp(${nilai},0.,1.);\nvec3 geometryPosition = - vViewPosition;`); }
// beri nilai kilap per warna pada geometri yang sudah dirakit
export function tandaiKilap(g,daftar){ const K=g.attributes.color,d=new Float32Array(K.count),l=Object.entries(daftar).map(([w,n])=>[new THREE.Color(w),n]); for(let i=0;i<K.count;i++)for(const [c,n] of l)if(Math.abs(K.getX(i)-c.r)+Math.abs(K.getY(i)-c.g)+Math.abs(K.getZ(i)-c.b)<2e-3){d[i]=n;break;} g.setAttribute('kl',new THREE.BufferAttribute(d,1)); return g; }
