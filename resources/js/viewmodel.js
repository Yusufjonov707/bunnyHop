'use strict';
// WebGL viewmodel overlay: CS:GO sport-glove right hand + karambit in reverse grip.
// Rendered on its own transparent canvas above the 2D game renderer.
function initViewmodel(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  const scene=new THREE.Scene();
  const cam=new THREE.PerspectiveCamera(55,1,0.01,20);

  // lighting tuned to the map's magenta-purple haze
  scene.add(new THREE.HemisphereLight(0xd9c4f0,0x2a1636,1.15));
  const key=new THREE.DirectionalLight(0xfff0dd,1.25);key.position.set(-1.5,2,1.2);scene.add(key);
  const rim=new THREE.DirectionalLight(0xff82f5,1.0);rim.position.set(0.6,0.4,-2);scene.add(rim);

  // rig: screen placement > armPivot: arm orientation (hand bone sits at pivot origin)
  const rig=new THREE.Group();scene.add(rig);
  const armPivot=new THREE.Group();rig.add(armPivot);
  const diag={bones:[],meshes:[]};
  let ready=false;

  // --- tuning constants (found by screenshot iteration; window.VM_TUNE overrides for the test page) ---
  const T=Object.assign({
    RIG_POS:[0.30,-0.30,-0.78],           // bottom-right of view
    ARM_DIR:[0.30,0.42,-0.86],            // forearm points forward into the screen, slightly up-left
    ARM_ROLL:-1.0,                        // roll about forearm axis: back of the glove faces camera
    HAND_SCALE:2.7,                       // world scale of the arm
    KNIFE_WORLD:0.34,                     // knife length in world units
    KNIFE_POS:[-1.5,0.6,0.8],             // grip point in hand-bone units
    KNIFE_ROT:[1.35,0.25,2.9]             // handle through the fist, blade out the right, tip drooping
  },window.VM_TUNE||{});
  const RIG_POS=T.RIG_POS,ARM_DIR=T.ARM_DIR,ARM_ROLL=T.ARM_ROLL,HAND_SCALE=T.HAND_SCALE,
        KNIFE_WORLD=T.KNIFE_WORLD,KNIFE_POS=T.KNIFE_POS,KNIFE_ROT=T.KNIFE_ROT;

  // --- karambit (OBJ + png texture) ---
  const knifeTex=new THREE.TextureLoader().load(MODELS.karambitPNG);
  knifeTex.encoding=THREE.sRGBEncoding;knifeTex.flipY=true;
  const knifeMat=new THREE.MeshStandardMaterial({map:knifeTex,metalness:0.55,roughness:0.38});
  const knife=new THREE.OBJLoader().parse(atob(MODELS.karambitOBJ));
  knife.traverse(o=>{if(o.isMesh){o.material=knifeMat;o.frustumCulled=false;}});
  let knifeNative=1;
  const wrap=new THREE.Group();
  {
    const bb=new THREE.Box3().setFromObject(knife),sz=new THREE.Vector3();bb.getSize(sz);
    const c=new THREE.Vector3();bb.getCenter(c);
    knife.position.sub(c); // center it so rotation pivots make sense
    knifeNative=Math.max(sz.x,sz.y,sz.z);
    wrap.add(knife);
  }

  // --- gloves (skinned GLB) ---
  new THREE.GLTFLoader().parse(b64ToBuf(MODELS.gloveGLB),'',g=>{
    const root=g.scene;
    const bones={};
    root.traverse(o=>{
      if(o.isBone){bones[o.name]=o;diag.bones.push(o.name);}
      if(o.isMesh){
        diag.meshes.push(o.name+' / '+(o.material&&o.material.name));
        o.frustumCulled=false;
        if(o.material&&o.material.name==='Material.002')o.visible=false; // left glove off
      }
    });
    const hand=bones['hand_R'],elbow=bones['arm_lower_R'];
    if(!hand||!elbow){diag.error='hand_R/arm_lower_R bone not found';return;}

    // curl fingers into a fist for the reverse grip
    const curl=(n,a)=>{const b=bones[n];if(b)b.quaternion.multiply(
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),a));};
    for(const f of['index','middle','ring','pinky']){
      curl('finger_'+f+'_0_R',0.55);curl('finger_'+f+'_1_R',0.85);curl('finger_'+f+'_2_R',0.55);
    }
    curl('finger_thumb_1_R',0.45);curl('finger_thumb_2_R',0.35);

    root.updateMatrixWorld(true);
    const hp=new THREE.Vector3(),ep=new THREE.Vector3();
    hand.getWorldPosition(hp);elbow.getWorldPosition(ep);
    const forearm=hp.distanceTo(ep);
    diag.hand=hp.toArray().map(v=>+v.toFixed(3));
    diag.forearm=+forearm.toFixed(4);

    // normalize: hand at pivot origin, forearm axis aligned to ARM_DIR, uniform scale
    const s=HAND_SCALE*0.12/forearm;
    const holder=new THREE.Group();
    holder.scale.setScalar(s);
    root.position.copy(hp).negate();
    holder.add(root);
    const cur=hp.clone().sub(ep).normalize();                 // current forearm dir
    const want=new THREE.Vector3(...ARM_DIR).normalize();
    const q=new THREE.Quaternion().setFromUnitVectors(cur,want);
    holder.quaternion.premultiply(q);
    holder.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(want,ARM_ROLL));
    armPivot.add(holder);

    // forearm sleeve: the world-model glove has no arm, so fake one going off-screen
    const sleeve=new THREE.Mesh(
      new THREE.CylinderGeometry(0.062,0.10,0.65,20),
      new THREE.MeshStandardMaterial({color:0x11141f,roughness:1,metalness:0}));
    sleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),want);
    sleeve.position.copy(want).multiplyScalar(-0.38);
    sleeve.position.x+=0.05;
    armPivot.add(sleeve);

    // knife rides the hand bone; scale so its world length = KNIFE_WORLD
    hand.add(wrap);
    armPivot.updateMatrixWorld(true);
    const ws=new THREE.Vector3();hand.getWorldScale(ws);
    diag.handWorldScale=+ws.x.toFixed(5);
    wrap.scale.setScalar(KNIFE_WORLD/knifeNative/ws.x);
    wrap.position.set(...KNIFE_POS);
    wrap.rotation.set(...KNIFE_ROT);
    ready=true;
  },e=>{diag.error=String(e&&e.message||e);});

  rig.position.set(...RIG_POS);

  function resize(w,h){
    renderer.setSize(w,h,false);
    cam.aspect=w/h;cam.updateProjectionMatrix();
  }
  // state: {t, swayX, swayY, bob, drop}
  function update(st){
    rig.position.set(
      RIG_POS[0]+st.swayX*0.0016,
      RIG_POS[1]-st.swayY*0.0014-st.bob*0.006-st.drop*0.004,
      RIG_POS[2]);
    rig.rotation.z=-st.swayX*0.0022;
    rig.rotation.x=st.swayY*0.0016+st.drop*0.006;
    renderer.render(scene,cam);
  }
  return {update,resize,diag,isReady:()=>ready};
}
