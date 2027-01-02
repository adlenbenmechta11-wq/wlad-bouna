// ولاد بونة — الـ12 تقنية الرسومية. كل وحدة عندها مفتاح في FX (1 شاعلة، 0 طافية)
'use strict';
const FXN = [['noise', 'نويز إجرائي', 'يكسر اللون المسطّح'], ['normal', 'نورمال ماب', 'شقوق ونتوءات'], ['rough', 'خريطة الخشونة', 'لامع ومطفي وصدا'], ['ao', 'تظليل الزوايا', 'الفراغات والأركان'], ['soft', 'ظل ناعم', 'يتوسّع كل ما بعد'], ['sss', 'نفاذ الضو', 'الورق، العلم، الباراسول'], ['refl', 'انعكاس مستوي', 'البرك والبحر'], ['caust', 'كوستيك', 'ضو يرقص تحت الما'], ['rim', 'حافة فرينل', 'حاشية مضيئة'], ['fog', 'ضباب حجمي', 'أشعة بين الشجر'], ['bloom', 'توهّج', 'حول الأضواء'], ['aces', 'ACES سينمائي', 'توازن الضو']];
const FX = Object.fromEntries(FXN.map(a => [a[0], { value: 1 }]));
const FU = { fT: { value: 0 }, fWet: { value: 0 }, fRain: { value: 0 }, fNight: { value: 0 }, mT: { value: null }, mM: { value: new THREE.Matrix4() }, mK: { value: 0 }, mSky: { value: new THREE.Color() } };
for (const k in FX) FU['x_' + k] = FX[k];

// 5) ظل بنص ظل متغيّر: نحوّسو على الحاجز، ومن بعدو نحسبو عرض الحاشية
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('#if defined( SHADOWMAP_TYPE_PCF )', `#if 1
      float ang = 6.2832 * fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
      if ( shadowRadius < 0.5 ) { shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ); }
      else {
        float zb = 0.0, nb = 0.0;
        for ( int i = 0; i < 16; i ++ ) { float r = i < 7 ? 0.05 + 0.032 * float( i ) : sqrt( ( float( i ) - 6.5 ) / 9.0 ), a = float( i ) * 2.39996 + ang; float d = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * r * 0.0075 ) ); if ( d < shadowCoord.z ) { zb += d; nb += 1.0; } }
        { float w = nb > 0.0 ? clamp( ( shadowCoord.z - zb / nb ) * 0.105, 0.00042, 0.0075 ) : 0.0014; if ( nb < 6.0 ) w = min( w, 0.0009 + nb * 0.0004 ); shadow = 0.0; for ( int i = 0; i < 22; i ++ ) { float r = sqrt( ( float( i ) + 0.5 ) / 22.0 ), a = float( i ) * 2.39996 + ang; shadow += texture2DCompare( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * r * w, shadowCoord.z - w * 0.12 ); } shadow /= 22.0; }
      }
    #elif defined( SHADOWMAP_TYPE_PCF )`);

const FX_GL = `
varying vec3 fW;uniform float fT,fWet,fRain,fNight,mK,x_noise,x_normal,x_rough,x_sss,x_refl,x_caust,x_rim;uniform sampler2D mT;uniform mat4 mM;uniform vec3 mSky;
float fh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){return fn(p)*.5+fn(p*2.03+7.)*.27+fn(p*4.1+3.)*.15+fn(p*8.3+1.)*.08;}
float fcau(vec2 q){float s=0.;for(int i=0;i<3;i++){float k=float(i);vec2 r=q*(1.+k*.6)+vec2(fT*.35+k*3.,-fT*.28);s+=pow(max(0.,1.-abs(sin(r.x+sin(r.y*1.3+fT*.6))*cos(r.y-cos(r.x*1.1-fT*.5)))),6.);}return s;}
vec3 fbump(vec3 n,float h,float k){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);vec3 r=abs(d)*n-k*g;float l=dot(r,r);return l>1e-14&&l<1e14?r/sqrt(l):n;}
float fn0s(vec3 p){return fbm3(p*2.3);}
float fN0,fPud,fWe;`;
const NANFIX = 'if(any(isnan(outgoingLight))||any(isinf(outgoingLight)))outgoingLight=diffuseColor.rgb*.25;if(any(isnan(outgoingLight)))outgoingLight=vec3(.02);outgoingLight=clamp(outgoingLight,0.,60.);';
// واجهات البنايات: شبابيك غارقة في الحيط، بيوت حقيقية وراهم، برسيانات ولوان تتبدل من دار لدار، أبواب ڤاراجات، وجير قديم
const FAC = new Set(['colon', 'old', 'cite', 'villa', 'riv', 'brq']), facPl = { value: null };
const FAC_GL = `
{float fd0=distance(cameraPosition,fW);vec2 cu=vMapUv*4.;vec2 ci=floor(cu),cf=fract(cu);float h1=fh(vec3(ci,1.)),h2=fh(vec3(ci,23.)),h3=fh(vec3(ci,57.)),bid=fh(vec3(floor(cu.x/64.),9.,2.)),b2=fh(vec3(floor(cu.x/64.),4.,8.));
vec3 vd=normalize(fW-cameraPosition);vec3 wn=(vec4(vNormal,0.)*viewMatrix).xyz;wn.y=0.;wn=normalize(wn+vec3(1e-6));if(dot(wn,vd)>0.)wn=-wn;
vec3 p1=-dFdx(vViewPosition),p2=-dFdy(vViewPosition);vec2 d1=dFdx(vMapUv),d2=dFdy(vMapUv);float det=d1.x*d2.y-d1.y*d2.x;det=abs(det)<1e-12?1e-12:det;vec3 tu=(p1*d2.y-p2*d1.y)/det,tv=(p2*d1.x-p1*d2.x)/det;float mu=clamp(length(tu),4.,40.),mv=clamp(length(tv),4.,40.);{vec3 tw=(vec4(tu,0.)*viewMatrix).xyz;tu=vec3(wn.z,0.,-wn.x);if(dot(tw,tu)<0.)tu=-tu;}
vec3 dv=vec3(dot(vd,tu),vd.y,max(.12,-dot(vd,wn)));float near=smoothstep(170.,90.,fd0);
float gm=1.-smoothstep(.13,.3,texture2D(roughnessMap,vRoughnessMapUv).g);vec2 ub=vMapUv+dv.xy/vec2(mu,mv)/dv.z*.17*near;float gb=1.-smoothstep(.13,.3,texture2D(roughnessMap,ub).g);
float sh=0.;
#if NUM_DIR_LIGHTS>0
{vec3 L=normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz);float lz=dot(L,wn);if(lz>.02){vec2 us=ub+vec2(dot(L,tu),L.y)/vec2(mu,mv)/max(lz,.22)*.17;sh=gm*smoothstep(.13,.3,texture2D(roughnessMap,us).g)*near;}}
#endif
float hm=(vMapUv.y-16.*step(8.,vMapUv.y))*12.8;
// الجير: خامة مصوّرة + ترقيع + رطوبة لتحت
vec2 wu=vec2((vMapUv.x-floor(vMapUv.x/16.)*16.)*13.6,fW.y);vec3 pl=texture2D(facPl,wu*.31).rgb;float pg=dot(pl,vec3(.333));vec3 wa=diffuseColor.rgb;wa*=mix(1.,clamp(pg/PLAVG,.5,1.5),.85*smoothstep(90.,20.,fd0));
float big=fbm3(vec3(wu*.17,bid*40.)),md=fbm3(vec3(wu*.9,bid*17.));float pat=smoothstep(.56,.6,md+.12*(big-.5))*step(.35,bid);wa=mix(wa,vec3(.46,.43,.39)*(.75+.5*pg/PLAVG),pat*.5*(1.-.85*fCl));
wa*=mix(1.,.62,smoothstep(1.3,.0,hm+1.2*(md-.5))*.9);float st=fn(vec3(wu.x*3.1,wu.y*.11,bid*9.));wa=mix(wa,wa*vec3(.6,.53,.44),smoothstep(.62,.9,st)*(.25+.55*b2));
vec3 em=totalEmissiveRadiance*step(.5,h1)*1.5;
// الڤاراج والأبواب في الأرضي
float dr=0.;if(GARG>.5&&ci.y<.5&&h3<GARP){vec2 a=vec2((cf.x-.5)*mu*.25,hm);float w=mix(1.25,.62,step(GARP*.72,h3)),ht=mix(2.45,2.25,step(GARP*.72,h3));float ins=step(abs(a.x),w)*step(a.y,ht);float fr=step(abs(a.x),w+.09)*step(a.y,ht+.09);
if(fr>.5){gm=0.;gb=0.;sh=0.;dr=1.;vec3 dc=h2<.28?vec3(.16,.27,.34):h2<.5?vec3(.33,.35,.36):h2<.66?vec3(.12,.25,.17):h2<.84?vec3(.28,.17,.1):vec3(.62,.6,.55);float rb;if(w>1.){float l=fract(a.y*9.5);rb=.55+.6*smoothstep(0.,.45,l)*smoothstep(1.,.55,l);rb*=step(.06,a.y);}else{vec2 pn=abs(fract(vec2(a.x/.62,a.y/.75)*1.)-.5);rb=.8+.3*smoothstep(.40,.37,max(pn.x,pn.y))-.35*step(abs(a.x),.012);}
float ru=smoothstep(.5,.75,fbm3(vec3(wu*2.1,3.))+.25*smoothstep(.7,.0,a.y));dc=mix(dc,vec3(.2,.085,.04),ru*.55);wa=mix(vec3(.30,.28,.25),dc*rb,ins);wa*=mix(.35,1.,smoothstep(0.,.22,ht-a.y+(1.-ins)))*mix(.5,1.,smoothstep(0.,.12,w-abs(a.x)+(1.-ins)));em*=0.;roughnessFactor=mix(roughnessFactor,.5,ins);}}
vec3 c=wa;
if(gm>.02){float see=gb;
// حاشية الشباك
vec3 rv=wa*.72;
// الداخل
float lv=h1<PERS?mix(.16,.62,h2*h2):2.;float sl=step(lv,cf.y)*step(h1,PERS);vec3 pc=b2<.3?vec3(.70,.68,.62):b2<.5?vec3(.30,.19,.11):b2<.7?vec3(.13,.27,.2):b2<.85?vec3(.45,.46,.46):vec3(.2,.32,.42);if(h3>.9)pc=vec3(.62,.58,.5);float l=fract(fW.y*17.);pc*=(.58+.5*smoothstep(0.,.4,l)*smoothstep(1.,.5,l))*(.85+.3*md);
vec3 d=vec3(dv.x/(mu*.125),dv.y/(mv*.125),dv.z/3.4);d.xy=mix(d.xy,vec2(.0004),lessThan(abs(d.xy),vec2(.0004)));vec2 bf=fract(ub*4.);vec3 o=vec3(bf*2.-1.,0.);vec3 e=(vec3(sign(d.x),sign(d.y),1.)-o)/d;float k=min(min(e.x,e.y),e.z);vec3 q=o+d*max(k,0.);vec3 rw=mix(mix(vec3(.66,.58,.45),vec3(.5,.58,.56),h2),vec3(.7,.5,.42),step(.8,h3));vec3 ro=k==e.y?(d.y>0.?vec3(.78):vec3(.33,.22,.14)):rw*(k==e.z?.9-.4*step(abs(q.x-.3*h1),.35)*step(q.y,.15):.75);ro*=mix(1.,.32,clamp(q.z,0.,1.));
float on=step(.56,h2);float day=.05;
#if NUM_DIR_LIGHTS>0
day=.07+.05*directionalLights[0].color.r;
#endif
ro*=mix(day,mix(.012,1.25,on),fNight);ro*=mix(vec3(1.),vec3(1.,.8,.52),fNight);
// ستائر
float cw=mix(.1,.95,h3*h3);float cx=abs(bf.x*2.-1.);float cur=step(1.-cw*.62,cx+.0)*step(h3*1.3,1.2);cur=max(cur,step(.8,h1));float fo=.72+.28*sin(bf.x*90.+sin(bf.y*6.+h1*9.)*1.6);vec3 cc=mix(vec3(.82,.78,.7),mix(vec3(.62,.34,.26),vec3(.42,.52,.58),h1),step(.72,h2))*fo;
vec3 inD=mix(vec3(.02),cc*.34,cur*(1.-.25*h2));vec3 inE=mix(ro,ro*cc*.55,cur);
float bars=ci.y<.5?step(.86,abs(fract(cf.x*13.)*2.-1.)):0.;inD=mix(inD,vec3(.05),bars);inE*=1.-bars;
vec3 gc=mix(inD,pc,sl);vec3 ge=mix(inE,vec3(0.),sl);
c=mix(wa,mix(rv,gc,see),gm);c*=1.-sh*.62;em=mix(em,ge*see,gm*near);roughnessFactor=mix(roughnessFactor,mix(.07,.7,max(sl,1.-see)),gm);normal=normalize(mix(normal,(viewMatrix*vec4(wn,0.)).xyz,gm*(1.-.0)));}
diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.25*gm),c,mix(.0,1.,smoothstep(420.,240.,fd0)));totalEmissiveRadiance=em;}`;
// k: floor أرض | wall حيط | metal معدن | cloth قماش | leaf ورق | shop محل | plain
function enhance(m, k, name) {
  const prev = m.onBeforeCompile; m.customProgramCacheKey = () => 'fx-' + name;
  m.onBeforeCompile = (s, r) => {
    prev && prev.call(m, s, r); Object.assign(s.uniforms, FU);
    s.vertexShader = 'varying vec3 fW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nfW=(modelMatrix*q).xyz;}');
    let f = s.fragmentShader; const R = (a, b) => { if (!f.includes(a)) console.error('fx: ناقص ' + a + ' في ' + name); f = f.replace(a, b); };
    R('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + FX_GL);
    const amp = { floor: .3, wall: .26, metal: .2, cloth: .12, leaf: .3, shop: .12, plain: .22 }[k];
    let col = `fN0=fbm3(fW*${k === 'leaf' ? '.35' : k === 'floor' ? '.21' : '.33'});float fn1=fbm3(fW*${k === 'floor' ? '3.1' : '4.7'}+11.);fWe=0.;fPud=0.;`;
    if (k === 'floor') col += 'float wd=distance(cameraPosition,fW);{float hh=fbm3(vec3(fW.xz*.16,1.7));fPud=smoothstep(.75-.33*fWet,.81-.3*fWet,hh)*step(.02,fWet)*smoothstep(130.,70.,wd);fWe=clamp(smoothstep(.5-.45*fWet,.72-.3*fWet,hh),0.,1.)*min(1.,fWet*1.6);}';
    col += `diffuseColor.rgb*=1.+x_noise*(${amp.toFixed(2)}*(fN0-.5)*2.+${(amp * .55).toFixed(3)}*(fn1-.5)*2.);`;
    if (k === 'floor') col += 'diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.98,.88),x_noise*smoothstep(.5,.75,fn(fW*.09+4.)));{float st=smoothstep(.70,.80,fn(fW*1.3+20.))*fn(fW*9.);diffuseColor.rgb*=1.-x_noise*.42*st;}diffuseColor.rgb*=mix(1.,.56,max(fWe*.8,fPud));';
    if (k === 'wall') col += '{float s1=fn(vec3((fW.x+fW.z)*2.3,fW.y*.13,(fW.x-fW.z)*2.3)),s2=fn(vec3((fW.x+fW.z)*6.1,fW.y*.32,(fW.x-fW.z)*6.1));diffuseColor.rgb*=1.-x_noise*(.3*smoothstep(.52,.9,s1)+.16*smoothstep(.6,.95,s2));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.93,.84,.7),x_noise*smoothstep(.5,.8,fN0)*.6);}';
    if (k === 'metal') col += 'float ru=smoothstep(.56,.72,fbm3(fW*2.6+5.))*x_rough;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.095,.04)*(.6+fn1),ru*.75);';
    R('#include <color_fragment>', '#include <color_fragment>\n{' + col.replace('float ru=', 'fPud=').replace(/\bru\b/g, 'fPud') + '}');
    let ro = 'roughnessFactor=mix(.78,roughnessFactor,x_rough);roughnessFactor=clamp(roughnessFactor*(1.+x_rough*(fN0-.5)*.7),.03,1.);'; if (k === 'floor') ro += 'roughnessFactor=mix(roughnessFactor,.3,fWe*.75*x_rough);roughnessFactor=mix(roughnessFactor,.04,fPud);'; if (k === 'metal') ro += 'roughnessFactor=mix(roughnessFactor,.92,fPud);';
    R('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + ro); if (k === 'metal') R('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-fPud*.9;');
    // 2) النورمال: الماب المصوّرة + نتوء دقيق محسوب
    const bs = { floor: 26, wall: 21, metal: 34, cloth: 60, leaf: 0, shop: 0, plain: 28 }[k], bk = { floor: .008, wall: .008, metal: .003, cloth: .004, plain: .006 }[k];
    if (bs) R('#include <normal_fragment_maps>', `vec3 fgn=normal;\n#include <normal_fragment_maps>\n{float fd=length(vViewPosition);normal=normalize(mix(fgn,normal,x_normal));if(fd<26.){float h=fn(fW*${bs.toFixed(1)})+.5*fn(fW*${(bs * 2.1).toFixed(1)});normal=fbump(normal,h,${bk}*x_normal*smoothstep(26.,6.,fd));}${k === 'floor' ? 'normal=normalize(mix(normal,fgn,fPud));if(fRain>.01&&fPud>.1){vec2 c=fW.xz*3.;vec2 i=floor(c),q=fract(c)-.5;float t0=fract(fT*1.4+fh(vec3(i,2.)));float d=length(q)-t0*.45;normal=normalize(normal+vec3(q.x,0.,q.y)*sin(d*46.)*exp(-abs(d)*22.)*(1.-t0)*2.*fRain);}' : ''}}`);
    // 6) نفاذ الضو  9) الحافة
    let em = ''; if (k === 'cloth' || k === 'leaf') em += `\n#if NUM_DIR_LIGHTS>0\n{vec3 L=directionalLights[0].direction,V=normalize(vViewPosition);float b=pow(clamp(dot(V,-normalize(L+normal*.35+vec3(1e-5))),0.,1.),${k === 'leaf' ? '2.' : '1.5'}),w=clamp(-dot(normal,L),0.,1.);totalEmissiveRadiance+=x_sss*diffuseColor.rgb*${k === 'leaf' ? 'vec3(1.05,1.15,.35)' : 'vec3(1.1,1.,.9)'}*directionalLights[0].color*(b*${k === 'leaf' ? '.3' : '.3'}+w*.1+.02);}\n#endif`;
    if (k !== 'floor' && k !== 'shop') em += '\n#if NUM_DIR_LIGHTS>0\n{float r=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),4.);totalEmissiveRadiance+=x_rim*r*(diffuseColor.rgb*.6+.08)*directionalLights[0].color*' + ({ wall: '.03', leaf: '.05' }[k] || '.12') + ';}\n#endif';
    if (k === 'shop') em += SHOP_GL; if (FAC.has(name)) { const g = { colon: [1, .3, .3], old: [1, .5, .25], cite: [1, .34, .62], villa: [1, .5, .5], riv: [0, 0, .3], brq: [1, .55, .2] }[name]; s.uniforms.facPl = facPl; f = f.replace('varying vec3 fW;', 'varying vec3 fW;float fCl;uniform sampler2D facPl;'); if (name === 'colon') f = f.replace('#include <color_fragment>\n{', COLON_COL() + '\n{'); em += FAC_GL.replaceAll('PLAVG', '.55').replaceAll('GARG', g[0].toFixed(1)).replaceAll('GARP', g[1].toFixed(2)).replaceAll('PERS', g[2].toFixed(2)); } if (em) R('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + em);
    // 7) انعكاس حقيقي في البرك  8) كوستيك على اللي تحت الما
    if (k === 'floor') R('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS>0
if(fW.y<-.02)outgoingLight+=x_caust*diffuseColor.rgb*directionalLights[0].color*fcau(fW.xz*.9)*.25*exp(fW.y*.4);
#endif
if(fPud>.01){vec3 V=normalize(vViewPosition);float fr=.05+.95*pow(1.-clamp(dot(normal,V),0.,1.),5.);vec4 q=mM*vec4(fW,1.);vec2 u=q.xy/q.w;vec3 vn=normal-fgn;u+=vn.xy*.12;vec3 rf=mSky;if(mK>.01&&u.x>.0&&u.x<1.&&u.y>0.&&u.y<1.){vec3 c=texture2D(mT,u).rgb;rf=mix(mSky,c,mK*smoothstep(0.,.06,min(min(u.x,1.-u.x),min(u.y,1.-u.y))));}outgoingLight=mix(outgoingLight,rf,fPud*x_refl*clamp(fr*1.5+.12,0.,.88));}
#include <opaque_fragment>`);
    f = f.replace('#include <opaque_fragment>', NANFIX + '\n#include <opaque_fragment>'); s.fragmentShader = f;
  }; m.needsUpdate = true; return m;
}
// داخل المحل: غرفة محسوبة خلف الزجاج، بلا أي مجسم زايد
const SHOP_GL = `
{float gl=1.-smoothstep(.13,.3,texture2D(roughnessMap,vRoughnessMapUv).g);float id=floor(vMapUv.x*16.);float r1=fh(vec3(id,3.,1.)),r2=fh(vec3(id,7.,2.)),r3=fh(vec3(id,1.,9.));
float sq=step(distance(fW.xz,vec2(-64.,-88.)),78.);if(r1<.2&&sq<.5&&vMapUv.y<.7){float l=fract(fW.y*9.);vec3 sh=mix(vec3(.42,.44,.45),vec3(.24,.33,.36),step(.5,r2))*(.62+.5*smoothstep(0.,.5,l)*smoothstep(1.,.6,l));sh*=1.-.35*x_noise*smoothstep(.45,.8,fn0s(fW));float in0=step(.06,fract(vMapUv.x*16.))*step(fract(vMapUv.x*16.),.94);diffuseColor.rgb=mix(diffuseColor.rgb,sh,in0);totalEmissiveRadiance*=1.-in0;gl*=1.-in0;}
if(gl>.02&&distance(cameraPosition,fW)<140.){vec3 n=normalize(cross(dFdx(fW),dFdy(fW)));vec3 vd=normalize(fW-cameraPosition);if(dot(n,vd)>0.)n=-n;vec3 t=normalize(vec3(n.z,0.,-n.x));vec3 d=vec3(dot(vd,t)/2.2,vd.y/2.1,max(.002,-dot(vd,n)/4.));d.xy=mix(d.xy,vec2(.0004),lessThan(abs(d.xy),vec2(.0004)));vec3 o=vec3(fract(vMapUv.x*16.)*2.-1.,(vMapUv.y/.72)*2.-1.,0.);vec3 e=(vec3(sign(d.x),sign(d.y),1.)-o)/d;float k=min(min(e.x,e.y),e.z);vec3 h=o+d*k;
vec3 wall=mix(vec3(.62,.52,.38),vec3(.42,.5,.5),r2)*(.55+.45*r3),c;if(k==e.z){vec2 q=vec2(h.x*7.,(h.y+1.)*3.);vec2 i=floor(q),g=fract(q);float w=fh(vec3(i,id));vec3 pr=mix(mix(vec3(.75,.2,.14),vec3(.85,.65,.22),fract(w*7.)),mix(vec3(.2,.42,.33),vec3(.82,.8,.72),fract(w*13.)),fract(w*29.));float b=step(.12,g.x)*step(g.x,.55+.4*w)*step(.1,g.y)*step(g.y,.35+.5*w);c=mix(wall*.6*(g.y<.07?1.6:1.),pr,b*step(h.y,.62));}else if(k==e.y){c=d.y>0.?vec3(.7)+3.2*step(abs(h.x),.5)*step(.35,abs(fract(h.z*2.)-.5)):mix(vec3(.46,.4,.33),vec3(.24,.2,.17),mod(floor(h.x*5.)+floor(h.z*9.),2.));}else{float ty=mod(id,16.);if(ty==7.||ty==3.||ty==4.||ty==12.){float s=floor(h.z*17.),w=fh(vec3(s,id,5.));vec3 pr=mix(mix(vec3(.62,.16,.18),vec3(.16,.2,.34),fract(w*7.)),mix(vec3(.86,.83,.76),vec3(.12,.12,.13),fract(w*13.)),fract(w*29.));c=mix(wall*.8,pr*(.65+.45*sin(fract(h.z*17.)*3.14)),step(-.5-.25*w,h.y)*step(h.y,.34));c=mix(c,vec3(.75),step(.34,h.y)*step(h.y,.38));}else{vec2 q=vec2(h.z*8.,(h.y+1.)*3.);float w=fh(vec3(floor(q),id+4.));vec3 pr=mix(mix(vec3(.8,.55,.28),vec3(.55,.2,.16),fract(w*7.)),mix(vec3(.25,.42,.5),vec3(.9,.88,.82),fract(w*13.)),fract(w*29.));float b=step(.12,fract(q.x))*step(fract(q.x),.9)*step(.08,fract(q.y))*step(fract(q.y),.35+.45*w)*step(h.y,.5);c=mix(wall*(fract(q.y)<.07?1.25:.7),pr*(.6+.5*w),b);}}
c*=mix(1.,.35,h.z);float on=max(sq,step(.3,r3));
#if NUM_DIR_LIGHTS>0
c*=mix(.2+.05*directionalLights[0].color.r,mix(.03,1.5,on),fNight)+.16*on;
#endif
diffuseColor.rgb*=1.-gl*.92;totalEmissiveRadiance=mix(totalEmissiveRadiance,c,gl);}}`;
