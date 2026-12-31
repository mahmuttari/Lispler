# Blender ortak yardımcıları: eksen etrafında dönen donatı parçaları (DON4). Başsız çalışır:
#   blender -b -P araclar/blender/donati_<ad>.py -- [kare_sayisi] [cikti_klasoru]
# Bu ortamda EEVEE yoktur (libEGL yok): Cycles (CPU) ve çizgi film gölgelendirmesi MALZEMEDE yapılır:
#   renk = taban renk x kademeli ışık (yüzey normali . sabit ışık yönü, sol üst) x yumuşak ortam kararması (AO düğümü).
# Çizgi: Freestyle (siluet + kenar + keskin kıvrım, koyu kahve, 1 px); saydam arka plan, ortografik kamera.
# Hiçbir şey kodla "çizilmez": üç boyutlu model Cycles ile render edilir, 4x boyuttan parça boyutuna küçültülür.
import bpy, math, os, sys, mathutils

ISIK = mathutils.Vector((-0.55, -0.42, 0.72)).normalized()   # yüzeyden ışığa: sol, kameraya doğru, yukarı (oyunun öbür resimleriyle aynı)
KADEME = [(0.00, 0.60), (0.36, 0.76), (0.56, 0.90), (0.76, 1.04)]  # (Map Range sonrası eşik, çarpan); eşikler dot -0.28, 0.12, 0.52 civarı
CIZGI_RENK = (63, 26, 0)  # ChatGPT resimlerindeki koyu kahve çizgi (sRGB)
SS = 4  # süper örnekleme
CIZGI_KALINLIK = 1.0  # px (nihai boyda)


def argumanlar():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return a


def srgb(r, g, b):
    """0-255 sRGB -> doğrusal (Blender renk girişi doğrusaldır)."""
    f = lambda c: ((c / 255 + 0.055) / 1.055) ** 2.4 if c / 255 > 0.04045 else c / 255 / 12.92
    return (f(r), f(g), f(b), 1.0)


def sifirla():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 24
    sc.cycles.use_denoising = False
    sc.cycles.filter_width = 1.3
    sc.cycles.max_bounces = 2
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.render.threads_mode = 'AUTO'
    sc.render.use_freestyle = True
    vl = bpy.context.view_layer
    vl.use_freestyle = True
    ls = vl.freestyle_settings.linesets.new('cizgi') if not vl.freestyle_settings.linesets else vl.freestyle_settings.linesets[0]
    ls.select_silhouette = True
    ls.select_border = True
    ls.select_crease = True
    ls.select_external_contour = False
    vl.freestyle_settings.crease_angle = math.radians(60)
    st = ls.linestyle or bpy.data.linestyles.new('cizgi')
    ls.linestyle = st
    st.color = tuple(srgb(*CIZGI_RENK)[:3])
    st.thickness = CIZGI_KALINLIK * SS
    st.thickness_position = 'CENTER'
    return sc


def kamera(sc, w, h, ppu, yaw=0.0, elev=0.0, kaydir=(0.0, 0.0)):
    """w x h: hedef parça boyutu (px); ppu: nihai boyutta birim başına piksel. Ortografik; yaw: Z çevresinde (+X yanına doğru, derece)."""
    sc.render.resolution_x = int(w * SS)
    sc.render.resolution_y = int(h * SS)
    sc.render.resolution_percentage = 100
    cam = bpy.data.cameras.new('kam')
    cam.type = 'ORTHO'
    cam.ortho_scale = max(w, h) / ppu
    cam.sensor_fit = 'AUTO'
    cam.shift_x, cam.shift_y = kaydir
    co = bpy.data.objects.new('kam', cam)
    sc.collection.objects.link(co)
    hedef = bpy.data.objects.new('hedef', None)
    sc.collection.objects.link(hedef)
    ya, el = math.radians(yaw), math.radians(elev)
    co.location = (20 * math.sin(ya) * math.cos(el), -20 * math.cos(ya) * math.cos(el), 20 * math.sin(el))
    c = co.constraints.new('TRACK_TO')
    c.target = hedef
    c.track_axis = 'TRACK_NEGATIVE_Z'
    c.up_axis = 'UP_Y'
    sc.camera = co
    return co


# ---------- malzemeler ----------
def _dugum(nt, tip, **kw):
    n = nt.nodes.new(tip)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def cel(ad, taban, ao_mesafe=0.7, ao_gucu=0.35):
    """Çizgi film malzemesi. taban: (nt) -> renk soketi veya RGBA demeti."""
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    cikis = _dugum(nt, 'ShaderNodeOutputMaterial')
    em = _dugum(nt, 'ShaderNodeEmission')
    geo = _dugum(nt, 'ShaderNodeNewGeometry')
    nokta = _dugum(nt, 'ShaderNodeVectorMath', operation='DOT_PRODUCT')
    nokta.inputs[1].default_value = tuple(ISIK)
    harita = _dugum(nt, 'ShaderNodeMapRange')
    harita.inputs['From Min'].default_value = -1.0
    harita.inputs['From Max'].default_value = 1.0
    rampa = _dugum(nt, 'ShaderNodeValToRGB')
    rampa.color_ramp.interpolation = 'CONSTANT'
    el_ = rampa.color_ramp.elements
    while len(el_) < len(KADEME):
        el_.new(0.5)
    for i, (p, c) in enumerate(KADEME):
        el_[i].position = p
        el_[i].color = (c, c, c, 1.0)
    ao = _dugum(nt, 'ShaderNodeAmbientOcclusion', samples=6)
    ao.inputs['Distance'].default_value = ao_mesafe
    ao.only_local = False
    aom = _dugum(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD')  # AO * g + (1-g)
    aom.inputs[1].default_value = ao_gucu
    aom.inputs[2].default_value = 1.0 - ao_gucu
    golge = _dugum(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    golge.inputs[0].default_value = 1.0
    nt.links.new(geo.outputs['Normal'], nokta.inputs[0])
    nt.links.new(nokta.outputs['Value'], harita.inputs['Value'])
    nt.links.new(harita.outputs['Result'], rampa.inputs['Fac'])
    nt.links.new(ao.outputs['AO'], aom.inputs[0])
    kar = _dugum(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    kar.inputs[0].default_value = 1.0
    nt.links.new(rampa.outputs['Color'], kar.inputs[6])
    gri = _dugum(nt, 'ShaderNodeCombineColor')
    for k in ('Red', 'Green', 'Blue'):
        nt.links.new(aom.outputs['Value'], gri.inputs[k])
    nt.links.new(gri.outputs['Color'], kar.inputs[7])
    b = taban(nt)
    if isinstance(b, tuple):
        golge.inputs[6].default_value = b
    else:
        nt.links.new(b, golge.inputs[6])
    nt.links.new(kar.outputs[2], golge.inputs[7])
    nt.links.new(golge.outputs[2], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], cikis.inputs['Surface'])
    return m


def renk(r, g, b):
    c = srgb(r, g, b)
    return lambda nt: c


def bant(a, b, olcek=5.0, bozulma=2.5, yon='X', koordinat='OBJECT', ara=None):
    """Ahşap damarı: dalga dokusu, iki ton arası. a/b sRGB (0-255) demeti."""
    def yap(nt):
        tc = _dugum(nt, 'ShaderNodeTexCoord')
        w = _dugum(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction=yon, wave_profile='SIN')
        w.inputs['Scale'].default_value = olcek
        w.inputs['Distortion'].default_value = bozulma
        w.inputs['Detail'].default_value = 1.5
        w.inputs['Detail Scale'].default_value = 1.2
        nt.links.new(tc.outputs[koordinat.title() if koordinat != 'OBJECT' else 'Object'], w.inputs['Vector'])
        r = _dugum(nt, 'ShaderNodeValToRGB')
        r.color_ramp.interpolation = 'LINEAR'
        r.color_ramp.elements[0].color = srgb(*a)
        r.color_ramp.elements[1].color = srgb(*b)
        nt.links.new(w.outputs['Fac'], r.inputs['Fac'])
        return r.outputs['Color']
    return yap


def seritler(renkler, u_say, v_say, esikler=None, faz=0.0):
    """UV üzerinde çapraz şeritler (ip bükümü): fract(u*u_say + v*v_say + faz) -> sabit kademeli renk rampası."""
    def yap(nt):
        tc = _dugum(nt, 'ShaderNodeTexCoord')
        ay = _dugum(nt, 'ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['UV'], ay.inputs['Vector'])
        m1 = _dugum(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD')
        m1.inputs[1].default_value = u_say
        nt.links.new(ay.outputs['X'], m1.inputs[0])
        m1.inputs[2].default_value = 0.0
        m2 = _dugum(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD')
        m2.inputs[1].default_value = v_say
        nt.links.new(ay.outputs['Y'], m2.inputs[0])
        nt.links.new(m1.outputs['Value'], m2.inputs[2])
        m3 = _dugum(nt, 'ShaderNodeMath', operation='ADD')
        m3.inputs[1].default_value = faz
        nt.links.new(m2.outputs['Value'], m3.inputs[0])
        fr = _dugum(nt, 'ShaderNodeMath', operation='FRACT')
        nt.links.new(m3.outputs['Value'], fr.inputs[0])
        r = _dugum(nt, 'ShaderNodeValToRGB')
        r.color_ramp.interpolation = 'CONSTANT'
        es = esikler or [i / len(renkler) for i in range(len(renkler))]
        while len(r.color_ramp.elements) < len(renkler):
            r.color_ramp.elements.new(0.5)
        for i, (p, c) in enumerate(zip(es, renkler)):
            r.color_ramp.elements[i].position = p
            r.color_ramp.elements[i].color = srgb(*c)
        nt.links.new(fr.outputs['Value'], r.inputs['Fac'])
        return r.outputs['Color']
    return yap


# ---------- geometri ----------
def _ekle(sc, nesne, mat, cizgi_px, ppu, ebeveyn=None, yumusat=True):
    # cizgi_px/ppu kullanılmaz (çizgiyi Freestyle çeker); eski çağrı imzası korunur
    nesne.data.materials.append(mat)
    if yumusat:
        for p in nesne.data.polygons:
            p.use_smooth = True
        nesne.data.use_auto_smooth = True
        nesne.data.auto_smooth_angle = math.radians(38)
    if ebeveyn is not None:
        nesne.parent = ebeveyn
    return nesne


def silindir(sc, ad, r, x0, x1, mat, cizgi_px, ppu, ebeveyn=None, eksen='X', konum=(0, 0, 0), seg=40, r2=None):
    """Eksen boyunca (X) r yarıçaplı silindir, x0..x1. konum: ek öteleme."""
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=(r if r2 is None else r2), depth=abs(x1 - x0), end_fill_type='NGON')
    o = bpy.context.active_object
    o.name = ad
    o.rotation_euler = (0, math.radians(90), 0)
    o.location = ((x0 + x1) / 2 + konum[0], konum[1], konum[2])
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    return _ekle(sc, o, mat, cizgi_px, ppu, ebeveyn)


def cubuk(sc, ad, p0, p1, r, mat, cizgi_px, ppu, ebeveyn=None, seg=24, r2=None):
    """p0'dan p1'e uzanan silindir (rastgele yön)."""
    v0, v1 = mathutils.Vector(p0), mathutils.Vector(p1)
    d = v1 - v0
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=(r if r2 is None else r2), depth=d.length, end_fill_type='NGON')
    o = bpy.context.active_object
    o.name = ad
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    o.location = (v0 + v1) / 2
    o.rotation_mode = 'XYZ'
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=False)
    return _ekle(sc, o, mat, cizgi_px, ppu, ebeveyn)


def kure(sc, ad, r, konum, mat, cizgi_px, ppu, ebeveyn=None, seg=28):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=konum)
    o = bpy.context.active_object
    o.name = ad
    return _ekle(sc, o, mat, cizgi_px, ppu, ebeveyn)


def halka(sc, ad, R, r, konum, mat, cizgi_px, ppu, ebeveyn=None, mseg=56, nseg=18):
    """Torus; halka ekseni X (UV: U ana çember, V küçük çember)."""
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=mseg, minor_segments=nseg, location=konum, generate_uvs=True)
    o = bpy.context.active_object
    o.name = ad
    o.rotation_euler = (0, math.radians(90), 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    return _ekle(sc, o, mat, cizgi_px, ppu, ebeveyn)


def bos(sc, ad, ebeveyn=None, konum=(0, 0, 0)):
    e = bpy.data.objects.new(ad, None)
    e.location = konum
    sc.collection.objects.link(e)
    if ebeveyn is not None:
        e.parent = ebeveyn
    return e


# ---------- çıktı ----------
def kareleri_uret(sc, donen, kare_say, aci_adim_fn, cikti_dir, onek, boyut, kalite=76, ekle=None):
    """Her kare: donen.rotation_euler = aci_adim_fn(i, kare_say); 4x render; boyut'a küçült; WEBP yaz. Geçici PNG'ler silinir."""
    from PIL import Image
    os.makedirs(cikti_dir, exist_ok=True)
    yollar = []
    for i in range(kare_say):
        donen.rotation_euler = aci_adim_fn(i, kare_say)
        if ekle:
            ekle(i, kare_say)
        bpy.context.view_layer.update()
        tmp = os.path.join(cikti_dir, f'_tmp_{onek}{i}.png')
        sc.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        im = Image.open(tmp).convert('RGBA').resize(boyut, Image.LANCZOS)
        yol = os.path.join(cikti_dir, f'{onek}{i}.webp')
        im.save(yol, 'WEBP', quality=kalite, method=6)
        os.remove(tmp)
        yollar.append(yol)
        print('kare', i, os.path.getsize(yol))
    return yollar
