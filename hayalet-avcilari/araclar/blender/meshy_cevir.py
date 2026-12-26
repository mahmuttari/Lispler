"""Hayalet Avcıları: Meshy'nin ürettiği (Mixamo iskeletli, tek ağlı) karakteri oyunun EKLEM SÖZLEŞMESİNE çevirir.

Çalıştırma (başsız, Blender 4.0):
  blender -b -P araclar/blender/meshy_cevir.py -- <kod> [kanit=<klasör>] [onizle=<klasör>] [cikis=<glb yolu>]
  ham gorsel/hammeshy/<kod>.glb  ->  www/model/avci-<kod>.glb   (kanit: önce/sonra el render'ları; onizle: sonuç GLB'nin 4 görünüşü)

Hat (hepsi genel; karaktere özgü ayarlar AYAR sözlüğünde):
  1. İçe aktar, animasyonu ve fazla ağları at, normalleri ve duruşu sıfırla (dinlenme/A-poz).
  2. FAZLA PARMAK: yalnız GEOMETRİYLE bulunur (kemik adı ya da parmak kemiği yok sayılır; el tek kemik olabilir). Elin ekseninden dışa
     en çok çıkıntı yapan köşeden başlayıp, parmak boyunu (parmak_boy) aşmayan bağlı çıkıntı bileşeni fazla parmaktır. Yüzleri silinir,
     delik kapatılır, UV kapatma yüzlerine komşu doku koordinatından verilir (boyasız).
  3. DURUŞ: A-pozdaki kollar sözleşmenin dinlenme duruşuna (kol_aci) indirilir, bacaklar dik yapılır (ayak yönü korunur);
     armatür değiştiricisi uygulanır (deformasyon pişer). Ölçek ve zemin: boy -> oyun birimi, ayak tabanı y=0, kalça z=0 çevresi.
  4. PARÇALAMA: her yüz, köşelerinin en ağır kemiğinin sözleşme eklemine atanır; eklem başına sert ağ m_<eklem>. Eklem sınırlarında
     komşu parçanın yüzleri (eklem başına cm cinsinden uzaklık) "etek" olarak iki tarafa da bindirilir: bükülünce çatlak görünmez.
     Normaller bütün ağdan alınır (özel normal): dinlenme duruşunda dikiş görünmez.
  5. Eklem düğümleri kemik başlarından (poza göre), goz_sag/goz_sol boş düğüm (bas altı), silah_tutamak (elSag altı, avuç ortası).
  6. Tek malzeme ten_doku, yalnız baseColor dokusu (JPEG, doku px), kontur_<eklem> ters kabukları (avci_ortak.kontur_kabuk).
Kemik -> eklem: Hips kalca; Spine/Spine1/Spine2/Shoulder govde; Neck/Head bas; Arm kol; ForeArm dirsek; Hand ve bütün parmaklar el;
UpLeg bacak; Leg diz; Foot/ToeBase bilek. Mixamo "Left" karakterin solu = +X = sözleşmede Sag (kemik başının x işaretinden doğrulanır).
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402

KOK = A.KOK

# ---------------------------------------------------------------- karaktere özgü ayarlar (yeni karakter = yeni satır)
AYAR_VARSAYILAN = dict(
    boy=98.0,               # oyun birimi (saç dahil toplam boy); şimdiki Blender modeli ~99, kod iskeleti ~108
    kol_aci=(14.0, 15.0),   # düşeyden derece: üst kol, ön kol (şimdiki Blender modelinde omuz->dirsek 14, dirsek->el 15)
    bacak_aci=0.0,          # düşeyden derece (bacaklar dik)
    goz=(0.083, 1.311),     # |x|, z metre (ham model; boş düğüm, kırpma şimdilik yok); yüzeye ışın atılarak ön yüze oturur
    doku=1024,              # baseColor kenar px
    fazla_parmak=True,
    etek={},                # {('kol','dirsek'): birim}: eklem çifti etek uzaklığı (varsayılanı ETEK)
    kontur_kalin=0.7, kontur_oran=0.3,
)
AYAR = {'kinkin': dict(fazla_parmak=False)}   # YEN1 (10 Aralık 2026): yeni Meshy 7.5 modelinde 6. parmak yok
# MSH2 (4 Aralık 2026): 12 karakterin elleri önce/sonra render'ıyla tek tek denetlendi; hiçbirinde fazla parmak YOK. Araç Kornet, bot ve
# Beti'de başparmağı (en dışa çıkan parça) siliyordu; Güllü, Ponko, Rani, Silsen, Veryi'de görünmez kırıntı; Mark, Kenit, Fanatik, Serçin'de
# parça bulamayıp duruyordu. Bu yüzden hepsinde kapalı (Kinkin'de gerçek 6. parmak vardı, onda açık kalır).
for _k in ('veryi', 'kornet', 'mark', 'kent', 'ponko', 'gul', 'rani', 'beti', 'fanatik', 'silsen', 'sercin', 'bot'):
    AYAR[_k] = dict(fazla_parmak=False)

# etek uzaklığı (oyun birimi): iki parçanın birbirine bindirdiği şerit genişliği (bükülmede dış taraftaki açıklığı kapatır)
ETEK = {('govde', 'kol'): 3.5, ('dirsek', 'kol'): 4.5, ('dirsek', 'el'): 3.0, ('bacak', 'kalca'): 4.5, ('bacak', 'diz'): 5.0,
        ('bilek', 'diz'): 3.5, ('bas', 'govde'): 3.0, ('govde', 'kalca'): 2.5, ('bacak', 'govde'): 3.0}
ETEK_VARSAYILAN = 3.0


def ayar(kod):
    """Kostüm modeli (<kod>-<n>) karakterin ayarını alır; fazla parmak silme kapalı başlar (her model ayrı
    Meshy üretimi, eli resimle denetlenir; gerekirse AYAR['<kod>-<n>'] ile açılır)."""
    a = dict(AYAR_VARSAYILAN)
    temel_kod, _, kostum = kod.rpartition('-')
    if temel_kod and kostum.isdigit():
        a.update(AYAR.get(temel_kod, {}))
        a['fazla_parmak'] = False
    a.update(AYAR.get(kod, {}))
    return a


# ---------------------------------------------------------------- yardımcılar
def argumanlar():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if not a:
        raise SystemExit('kullanım: blender -b -P meshy_cevir.py -- <kod> [kanit=<klasör>] [onizle=<klasör>] [cikis=<glb>]')
    o = {'kod': a[0]}
    for s in a[1:]:
        if '=' in s:
            k, v = s.split('=', 1)
            o[k] = v
    return o


def temel(ad):
    """'mixamorig:LeftHandIndex2' -> 'LeftHandIndex2'"""
    return ad.split(':', 1)[-1]


def yan_ve_tur(ad):
    """Kemik adı -> (eklem türü, yan) ; yan: +1 Left (+X), -1 Right, 0 yok. Tür None ise tanınmaz."""
    t = temel(ad)
    yan = 0
    for on, y in (('Left', 1), ('Right', -1)):
        if t.startswith(on):
            yan, t = y, t[len(on):]
            break
    if t in ('Hips',):
        return 'kalca', 0
    if t in ('Spine', 'Spine1', 'Spine2', 'Shoulder'):
        return 'govde', 0
    if t in ('Neck', 'Head', 'HeadTop_End', 'headfront') or t.startswith('Head'):
        return 'bas', 0
    if t == 'Arm':
        return 'kol', yan
    if t == 'ForeArm':
        return 'dirsek', yan
    if t.startswith('Hand'):
        return 'el', yan
    if t == 'UpLeg':
        return 'bacak', yan
    if t == 'Leg':
        return 'diz', yan
    if t in ('Foot', 'ToeBase', 'Toe_End'):
        return 'bilek', yan
    return None, yan


def kemik_bul(arm, parca, yan=0):
    """Adının sonu parca olan (Left/Right öneki yan'a göre) kemiği bulur."""
    on = {1: 'Left', -1: 'Right', 0: ''}[yan]
    for b in arm.pose.bones:
        if temel(b.name) == on + parca:
            return b
    raise SystemExit(f'kemik yok: {on}{parca}')


def yan_ad(tur, yan):
    return tur if yan == 0 else A.yan_ad(tur, yan)


# ---------------------------------------------------------------- 1) içe aktar
def ice_aktar(yol):
    A.sifirla()
    bpy.ops.import_scene.gltf(filepath=yol)
    meshler = [o for o in bpy.data.objects if o.type == 'MESH']
    ana = max(meshler, key=lambda o: len(o.data.polygons))
    for o in meshler:
        if o is not ana:
            bpy.data.objects.remove(o)
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    arm.animation_data_clear()
    for ac in list(bpy.data.actions):
        bpy.data.actions.remove(ac)
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
    arm.data.pose_position = 'POSE'
    bpy.context.view_layer.update()
    return ana, arm


def kaynakla(ana):
    """Konumu aynı köşeleri birleştirir (Meshy UV dikişlerinde köşeleri çoğaltır: delik kapatma ve komşuluk kaynaklı ağ ister).
    UV'ler yüz köşesi (loop) verisidir, birleştirme doku eşlemesini bozmaz; dışa aktarımda dikişler yeniden ayrılır.
    Özel (Meshy) normaller atılır: poz ve parçalamadan sonra bütün ağdan yeniden hesaplanır."""
    me = ana.data
    ilk = len(me.vertices)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    bm.to_mesh(me)
    bm.free()
    try:
        me.free_normals_split()
    except Exception:
        pass
    me.update()
    return ilk, len(me.vertices)


def doku_goruntusu(ana):
    for ms in ana.material_slots:
        if ms.material and ms.material.use_nodes:
            for n in ms.material.node_tree.nodes:
                if n.type == 'TEX_IMAGE' and n.image:
                    bt = [l for l in ms.material.node_tree.links if l.to_node.type == 'BSDF_PRINCIPLED' and l.to_socket.name == 'Base Color']
                    if bt and bt[0].from_node is n:
                        return n.image
    for ms in ana.material_slots:
        for n in ms.material.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image:
                return n.image
    raise SystemExit('baseColor dokusu bulunamadı')


# ---------------------------------------------------------------- 2) fazla parmak
def omurga_agirlik(ana):
    """köşe -> {kemik adı: ağırlık}"""
    gn = {g.index: g.name for g in ana.vertex_groups}
    return [{gn[g.group]: g.weight for g in v.groups} for v in ana.data.vertices]


def fazla_parmak_bul(ana, arm, yan, parmak_boy=0.075):
    """Fazla parmağın köşeleri; yalnız GEOMETRİYE dayanır (parmak kemiği ya da kemik adı yok: Meshy'nin el kemiği tek olabilir).
    Normal parmaklar elin ekseni boyunca aşağı sarkar; fazla parmak eksenden DIŞA doğru çıkıntı yapar. El köşeleri = en ağır kemiği
    bu yanın el kemiği olanlar. Çıkıntının ucu = eksene dik, elden dışa doğru en uzak köşe. Oradan, dışa eşiği (oc) adım adım
    indirilir; uçu içeren bağlı bileşen büyür. Bileşenin boyu (herhangi bir eksende) parmak_boy'u aşınca bileşen avuca/parmak
    sırasına kaynamıştır: bir önceki eşikteki bileşen fazla parmaktır. Doğrulama: bileşen en az 6 köşe ve boy <= parmak_boy."""
    me = ana.data
    gn = {g.index: g.name for g in ana.vertex_groups}
    el = {v.index for v in me.vertices if v.groups and yan_ve_tur(gn[max(v.groups, key=lambda g: g.weight).group]) == ('el', yan)}
    hb = kemik_bul(arm, 'Hand', yan)
    h, t = hb.head.copy(), hb.tail.copy()
    ax = (t - h).normalized()
    dis = Vector((yan, 0, 0))
    dis = (dis - ax * dis.dot(ax)).normalized()
    adj = {}
    for p in me.polygons:
        for a in p.vertices:
            adj.setdefault(a, set()).update(b for b in p.vertices if b != a)
    aday = [i for i in el if (me.vertices[i].co - h).dot(ax) > 0.04]
    if not aday:
        raise SystemExit(f'fazla parmak: el köşesi yok (yan {yan})')
    uc = max(aday, key=lambda i: (me.vertices[i].co - h).dot(dis))
    o_uc = (me.vertices[uc].co - h).dot(dis)

    def bilesen(oc):
        comp, st = {uc}, [uc]
        while st:
            u = st.pop()
            for w in adj.get(u, ()):
                if w in el and w not in comp and (me.vertices[w].co - h).dot(dis) > oc:
                    comp.add(w)
                    st.append(w)
        return comp

    def boy(comp):
        cs = [me.vertices[i].co for i in comp]
        return max(max(c[k] for c in cs) - min(c[k] for c in cs) for k in range(3))

    onceki, oc_onceki = {uc}, o_uc
    for k in range(1, 60):
        oc = o_uc - 0.002 * k
        comp = bilesen(oc)
        if boy(comp) > parmak_boy:
            break
        onceki, oc_onceki = comp, oc
    bilgi = {'uc_dis_cm': round(o_uc * 100, 1), 'kesit_dis_cm': round(oc_onceki * 100, 1), 'koseler': len(onceki),
             'boy_cm': round(boy(onceki) * 100, 1)}
    if len(onceki) < 6 or o_uc < 0.04:
        raise SystemExit(f'fazla parmak doğrulanamadı (yan {yan}): {bilgi}')
    return onceki, bilgi


def fazla_parmak_sil(ana, arm, yan, kes=None):
    """Fazla parmağı siler, deliği kapatır; (silinen köşe sayısı, bilgi)."""
    me = ana.data
    silinen, uyari = fazla_parmak_bul(ana, arm, yan)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    sv = {bm.verts[i] for i in silinen}
    sil = [f for f in bm.faces if any(v in sv for v in f.verts)]   # temiz kesim: halka komşu köşelerden geçer
    sinir_v = {v for f in sil for v in f.verts}
    bmesh.ops.delete(bm, geom=sil, context='FACES')
    artik = [v for v in sv if v.is_valid and not v.link_faces]
    if artik:
        bmesh.ops.delete(bm, geom=artik, context='VERTS')
    # sınır halkaları -> delik kapat
    kenarlar = [e for e in bm.edges if len(e.link_faces) == 1 and all(v in sinir_v for v in e.verts)]
    if os.environ.get('MESHY_DEBUG'):
        print('  sınır kenarı (tümü / süzülmüş):', sum(1 for e in bm.edges if len(e.link_faces) == 1), len(kenarlar),
              'sıfır yüzlü kenar', sum(1 for e in bm.edges if not e.link_faces), 'sinir_v', len(sinir_v))
    halkalar = []
    kalan = set(kenarlar)
    while kalan:
        e0 = kalan.pop()
        grup, yig = {e0}, [e0]
        while yig:
            e = yig.pop()
            for v in e.verts:
                for e2 in v.link_edges:
                    if e2 in kalan:
                        kalan.discard(e2)
                        grup.add(e2)
                        yig.append(e2)
        halkalar.append(list(grup))
    yeni = []
    for h in halkalar:
        r = bmesh.ops.holes_fill(bm, edges=h, sides=len(h) + 2)
        if os.environ.get('MESHY_DEBUG'):
            print('  delik kenarı', len(h), 'dolgu yüzü', len(r['faces']), 'silinen yüz', len(sil))
        yeni += r['faces']
    # kapatma yüzlerinin sarımı komşu yüzlerle uyumlu olmalı (ortak kenar iki yüzde ters yönde dolaşılır)
    ters = []
    for f in yeni:
        for l in f.loops:
            m = l.link_loop_radial_next
            if m is not l and m.face not in yeni:
                if m.vert == l.vert:
                    ters.append(f)
                break
    if ters:
        bmesh.ops.reverse_faces(bm, faces=ters)
    # kapak: halka düzlemsel değildir; çokgen üçgenlenince kıvrılıp koyu kanatlar yapıyordu. Merkeze dışa doğru hafif tepe (poke) ile
    # koni biçimli kapak yapılır, sonra halka ve merkez gevşetilir (yumuşak, parmaksız bir eklem kıvrımı).
    if yeni:
        bm.normal_update()
        el_basi = kemik_bul(arm, 'Hand', yan).head
        halka_v = {v for f in yeni for v in f.verts}
        pk = bmesh.ops.poke(bm, faces=[f for f in yeni if f.is_valid], offset=0.0, center_mode='MEAN')
        merkezler = list(pk['verts'])
        for c in merkezler:
            n = sum((f.normal for f in c.link_faces), Vector())
            dis = c.co - el_basi
            hal = [v for v in halka_v if v.is_valid and v is not c]
            ort = sum((v.co for v in hal), Vector()) / max(1, len(hal))
            r = max((v.co - ort).length for v in hal) if hal else 0.01
            yon = (ort - el_basi).normalized()
            c.co = ort + yon * (0.35 * r)          # dışa doğru tepe
        bm.normal_update()
        yeni = [f for c in merkezler for f in c.link_faces]
        smooth_v = list(halka_v | set(merkezler))
        for _ in range(4):
            bmesh.ops.smooth_vert(bm, verts=smooth_v, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm.normal_update()
    # doku: kapatma yüzleri komşu ten dokusundan tek bir noktayı alır (düz ten rengi; yeni boya yok)
    uv = bm.loops.layers.uv.active
    if uv and yeni:
        komsu = None
        for f in yeni:
            for l in f.loops:
                m = l.link_loop_radial_next
                if m is not l and m.face not in yeni:
                    komsu = m[uv].uv.copy()
                    break
            if komsu is not None:
                break
        if komsu is not None:
            for f in yeni:
                for l in f.loops:
                    l[uv].uv = komsu
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.update()
    return len(silinen), uyari


# ---------------------------------------------------------------- 3) duruş
def duz_aci(v, yan):
    """Düşey aşağıdan dışa doğru açı (rad): yan=+1 için +X dışa."""
    return math.atan2(yan * v.x, -v.z)


def don_y(pb, pivot, aci):
    R = Matrix.Translation(pivot) @ Matrix.Rotation(aci, 4, 'Y') @ Matrix.Translation(-pivot)
    pb.matrix = R @ pb.matrix
    bpy.context.view_layer.update()


def don_x(pb, pivot, aci):
    R = Matrix.Translation(pivot) @ Matrix.Rotation(aci, 4, 'X') @ Matrix.Translation(-pivot)
    pb.matrix = R @ pb.matrix
    bpy.context.view_layer.update()


def durus_ver(arm, a):
    for yan in (1, -1):
        kol = kemik_bul(arm, 'Arm', yan)
        on = kemik_bul(arm, 'ForeArm', yan)
        el = kemik_bul(arm, 'Hand', yan)
        t1, t2 = (math.radians(x) for x in a['kol_aci'])
        mevcut = duz_aci(on.head - kol.head, yan)
        don_y(kol, kol.head.copy(), yan * (mevcut - t1))
        mevcut = duz_aci(el.head - on.head, yan)
        don_y(on, on.head.copy(), yan * (mevcut - t2))
        # bacak: uyluk ve baldır dikey; ayak yönü korunur (taban düz kalır)
        ub = kemik_bul(arm, 'UpLeg', yan)
        dz = kemik_bul(arm, 'Leg', yan)
        ft = kemik_bul(arm, 'Foot', yan)
        ayak_don = ft.matrix.to_3x3().copy()
        tb = math.radians(a['bacak_aci'])
        don_y(ub, ub.head.copy(), yan * (duz_aci(dz.head - ub.head, yan) - tb))
        v = dz.head - ub.head                      # uyluk da yan görünüşte dik (diz kalçanın tam altında)
        don_x(ub, ub.head.copy(), math.atan2(-v.y, -v.z))
        don_y(dz, dz.head.copy(), yan * (duz_aci(ft.head - dz.head, yan) - tb))
        # yan görünüşte de baldır dik: bilek dizin tam altına gelir (IK zinciri ve kemik doğrultusu düşey ister)
        v = ft.head - dz.head
        don_x(dz, dz.head.copy(), math.atan2(-v.y, -v.z))
        ft.matrix = Matrix.Translation(ft.head.copy()) @ ayak_don.to_4x4()
        bpy.context.view_layer.update()


def pisir(ana):
    """Armatür değiştiricisini uygulanmış (poz verilmiş) kopya ağ."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ana.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    return me


# ---------------------------------------------------------------- 4) parçalama
def taninan_ata(arm, ad):
    """Kemik adından (tür, yan, kemik_adı) döndür; tanınmazsa atalarda ara."""
    tur, yan = yan_ve_tur(ad)
    if tur is not None:
        return tur, yan, ad
    b = arm.data.bones.get(ad)
    if b is None:
        return None, 0, ad
    p = b.parent
    adim = 0
    while p is not None and adim < 64:
        t, y = yan_ve_tur(p.name)
        if t is not None:
            return t, y, p.name
        p = p.parent
        adim += 1
    return None, 0, ad


def kose_eklem_agirliklari(ana, arm):
    """köşe -> {eklem adı: ağırlık} (sözleşme eklemleri; Left = +X = Sag kemik başından doğrulanır)."""
    gn = {g.index: g.name for g in ana.vertex_groups}
    yan_x = {}
    for b in arm.data.bones:
        yan_x[b.name] = b.head_local.x
    ek = {}
    for gi, ad in gn.items():
        tur, yan, kaynak = taninan_ata(arm, ad)
        if tur is None:
            ek[gi] = None
            continue
        if yan != 0:
            x = yan_x.get(kaynak, 0.0)
            if abs(x) > 0.02 and (x > 0) != (yan > 0):
                raise SystemExit(f'Mixamo yanı ile X işareti uyuşmuyor: {kaynak} x={x}')
        ek[gi] = yan_ad(tur, yan)
    sonuc = []
    for v in ana.data.vertices:
        d = {}
        for g in v.groups:
            e = ek.get(g.group)
            if e:
                d[e] = d.get(e, 0.0) + g.weight
        sonuc.append(d)
    return sonuc


def yuz_eklemleri(me, kw):
    ek = []
    for p in me.polygons:
        t = {}
        for vi in p.vertices:
            for e, w in kw[vi].items():
                t[e] = t.get(e, 0.0) + w
        ek.append(max(t, key=t.get) if t else 'govde')
    # gürültü temizliği: kenar komşularının hepsi başka bir eklemse yüzü ona çevir (2 tur)
    kenar_yuz = {}
    for p in me.polygons:
        for k in p.edge_keys:
            kenar_yuz.setdefault(k, []).append(p.index)
    for _ in range(2):
        yeni = list(ek)
        for p in me.polygons:
            kom = [q for k in p.edge_keys for q in kenar_yuz[k] if q != p.index]
            if len(kom) >= 2:
                es = {ek[q] for q in kom}
                if len(es) == 1 and ek[p.index] not in es:
                    yeni[p.index] = next(iter(es))
        ek = yeni
    return ek


def kaynak_anahtar(co):
    return (round(co.x * 1e4), round(co.y * 1e4), round(co.z * 1e4))


def etek_yuzleri(me, ek, a):
    """eklem -> bindirilecek komşu yüz indeksleri kümesi (etek)."""
    # kaynak (konuma göre kaynaklı) köşe grafı
    kid = {}
    kos = [0] * len(me.vertices)
    for i, v in enumerate(me.vertices):
        kos[i] = kid.setdefault(kaynak_anahtar(v.co), len(kid))
    yuz_k = [[kos[i] for i in p.vertices] for p in me.polygons]
    konum = {}
    for i, v in enumerate(me.vertices):
        konum[kos[i]] = v.co
    parca_koseleri = {}
    for fi, k in enumerate(yuz_k):
        parca_koseleri.setdefault(ek[fi], set()).update(k)
    sonuc = {e: set() for e in parca_koseleri}
    tab = dict(ETEK)
    for kk, v in a['etek'].items():
        tab[tuple(kk)] = v

    def cift_mesafe(p, q):
        tp, tq = p.replace('Sag', '').replace('Sol', ''), q.replace('Sag', '').replace('Sol', '')
        return tab.get((tp, tq), tab.get((tq, tp), ETEK_VARSAYILAN))

    for q, kq in parca_koseleri.items():
        # q parçasının yüz grafı üstünde Dijkstra; kaynak: q'nun başka parçalarla paylaştığı köşeler
        yuzler_q = [fi for fi, e in enumerate(ek) if e == q]
        komsu = {}
        for fi in yuzler_q:
            k = yuz_k[fi]
            for j in range(len(k)):
                u, w = k[j], k[(j + 1) % len(k)]
                d = (konum[u] - konum[w]).length
                komsu.setdefault(u, []).append((w, d))
                komsu.setdefault(w, []).append((u, d))
        for p, kp in parca_koseleri.items():
            if p == q:
                continue
            ortak = kp & kq
            if not ortak:
                continue
            sinir = cift_mesafe(p, q)
            dist = {u: 0.0 for u in ortak}
            acik = list(ortak)
            while acik:
                acik.sort(key=lambda u: -dist[u])
                u = acik.pop()
                for w, d in komsu.get(u, ()):
                    nd = dist[u] + d
                    if nd <= sinir + 1e-9 and nd < dist.get(w, 1e9):
                        dist[w] = nd
                        acik.append(w)
            for fi in yuzler_q:
                k = yuz_k[fi]
                if all(u in dist for u in k) and sum(dist[u] for u in k) / len(k) <= sinir:
                    sonuc[p].add(fi)
    return sonuc


def normal_tablosu(me):
    """Konuma göre kaynaklı köşe normalleri (açı ağırlıklı): UV dikişi köşeleri aynı normali alır."""
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    acc = {}
    for f in bm.faces:
        for l in f.loops:
            k = kaynak_anahtar(l.vert.co)
            acc[k] = acc.get(k, Vector()) + f.normal * l.calc_angle()
    bm.free()
    return {k: v.normalized() for k, v in acc.items()}


def parca_ag(me, yuzler, oz, ad, normaller, icer=0.1):
    """yuzler: parçadaki bütün yüzler; oz: parçanın kendi yüzleri (gerisi etek). Etek yüzlerinin yalnız etekte kalan köşeleri
    yüzeyin icer birim içine alınır: komşu parçanın aynı yüzeyiyle çakışmaz (z-savaşı ve Cycles'ta kendi gölgesi olmaz)."""
    bm = bmesh.new()
    bm.from_mesh(me)
    kat = bm.verts.layers.float_vector.new('nrm_')     # katman eklemek BMVert başvurularını geçersiz kılar: önce eklenir
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    oz_v = {v for f in bm.faces if f.index in oz for v in f.verts}
    # köşelerinin hepsi parçanın kendi yüzlerine değen etek yüzü içeri çekilemez (kendi köşeleri oynatılamaz): komşu parçanın aynı
    # yüzüyle çakışıp koyu (z-savaşı/kendi gölgesi) yama yapar; böyle yüz etekten çıkarılır (komşu parça zaten çiziyor).
    sil = [f for f in bm.faces if f.index not in yuzler or (f.index not in oz and all(v in oz_v for v in f.verts))]
    ic = [v for f in bm.faces if f.index in yuzler and f.index not in oz for v in f.verts if v not in oz_v]
    for v in bm.verts:
        v[kat] = normaller[kaynak_anahtar(v.co)]
    for v in set(ic):
        v.co = v.co - v[kat] * icer
    bmesh.ops.delete(bm, geom=sil, context='FACES')
    pm = bpy.data.meshes.new(ad)
    bm.to_mesh(pm)
    bm.free()
    for p in pm.polygons:
        p.use_smooth = True
    try:
        pm.use_auto_smooth = True
        pm.auto_smooth_angle = math.pi
    except AttributeError:
        pass
    pm.normals_split_custom_set_from_vertices([Vector(d.vector) for d in pm.attributes['nrm_'].data])
    pm.attributes.remove(pm.attributes['nrm_'])
    return pm


# ---------------------------------------------------------------- malzeme (yalnız baseColor)
def taban_yay(img, tur=12):
    """Dikiş taşması: atlas adaları arasındaki SİYAH dolgu, küçültme ve mip-map'te ada kenarlarına karışıp dikişlerde koyu çizgi yapar.
    Dolgu piksellerine (tam siyaha yakın) en yakın ada renginin kenarı yayılır (yalnız Meshy'nin kendi renkleri, yeni boya yok)."""
    import numpy as np
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    dolgu = (px[..., :3].max(axis=2) < 0.01)
    for _ in range(tur):
        if not dolgu.any():
            break
        gecerli = ~dolgu
        top = np.zeros((h, w, 3), np.float32)
        say = np.zeros((h, w), np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            g = np.roll(np.roll(gecerli, dy, 0), dx, 1)
            c = np.roll(np.roll(px[..., :3], dy, 0), dx, 1)
            top += c * g[..., None]
            say += g
        yeni = dolgu & (say > 0)
        px[..., :3][yeni] = top[yeni] / say[yeni][:, None]
        dolgu = dolgu & ~yeni
    img.pixels[:] = px.reshape(-1)


def doku_malzemesi(img, px, gecici):
    boy = img.size[0]
    kopya = img.copy()
    taban_yay(kopya)
    if boy != px:
        kopya.scale(px, px)
    sc = bpy.context.scene
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 85
    sc.render.image_settings.color_mode = 'RGB'
    yol = os.path.join(gecici, 'ten_doku.jpg')
    kopya.save_render(yol, scene=sc)
    bpy.data.images.remove(kopya)
    yeni = bpy.data.images.load(yol)
    yeni.name = 'ten_doku'
    m = bpy.data.materials.new('ten_doku')
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = yeni
    nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.9
    p.inputs['Metallic'].default_value = 0.0
    for ad_ in ('Specular IOR Level', 'Specular'):
        if ad_ in p.inputs:
            p.inputs[ad_].default_value = 0.15
    return m


# ---------------------------------------------------------------- önizleme / kanıt render'ı
def render_ayar():
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 16
    sc.cycles.use_denoising = False
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.view_settings.view_transform = 'Standard'
    if not sc.world:
        sc.world = bpy.data.worlds.new('d')
    sc.world.use_nodes = True
    bg = sc.world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.9, 0.93, 1.0, 1)
    bg.inputs['Strength'].default_value = 1.3
    return sc


def foto(sc, merkez, yon, olcek, w, h, yol):
    kd = bpy.data.cameras.new('k')
    kd.type = 'ORTHO'
    kd.ortho_scale = olcek
    ko = bpy.data.objects.new('k', kd)
    sc.collection.objects.link(ko)
    n = Vector(yon).normalized()
    ko.location = Vector(merkez) + n * 400
    ko.rotation_euler = (-n).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = ko
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.filepath = yol
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(ko)


def el_goruntusu(klasor, onek, arm, ana=None):
    """İki el yakın (ön görünüş): <onek>-sag.png (+X) ve <onek>-sol.png."""
    sc = render_ayar()
    for yan, ad in ((1, 'sag'), (-1, 'sol')):
        W = kemik_bul(arm, 'Hand', yan).head
        foto(sc, (W.x + yan * 0.04, W.y, W.z - 0.06), (0, -1, 0), 0.4, 480, 480, os.path.join(klasor, f'{onek}-{ad}.png'))
        foto(sc, (W.x, W.y, W.z - 0.06), (yan, 0, 0), 0.4, 480, 480, os.path.join(klasor, f'{onek}-{ad}-yan.png'))


def glb_onizle(glb, onek, kamera_merkez=(0, 0, 50), olcek=116, gorunumler=None, w=520, h=700, kontur=False):
    """Sonuç GLB'yi içe alıp ortografik görünüşlerini yazar (dokulu; kontur kabukları gizli)."""
    A.sifirla()
    bpy.ops.import_scene.gltf(filepath=glb)
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith('kontur'):
            o.hide_render = not kontur
            o.hide_viewport = not kontur
    sc = render_ayar()
    m = Vector(kamera_merkez)
    A._isik(sc, 'ana', 12000, (-60, -90, 90), m, 70, (1, 0.97, 0.92))
    A._isik(sc, 'dolgu', 5000, (90, -70, 30), m, 70, (0.85, 0.92, 1))
    A._isik(sc, 'kenar', 6000, (10, 90, 70), m, 40)
    yonler = gorunumler or {'on': (0, -1, 0), 'yan': (1, 0, 0), 'arka': (0, 1, 0), 'uc4': (-1, -1, 0.05)}
    for ad, yon in yonler.items():
        foto(sc, m, yon, olcek, w, h, f'{onek}-{ad}.png')


# ---------------------------------------------------------------- ana akış
def main():
    arg = argumanlar()
    kod = arg['kod']
    a = ayar(kod)
    ham = os.path.join(KOK, 'gorsel', 'hammeshy', f'{kod}.glb')
    cikis = arg.get('cikis') or os.path.join(KOK, 'www', 'model', f'avci-{kod}.glb')
    kanit = arg.get('kanit')
    gecici = os.path.join(kanit or '/tmp', f'meshy-{kod}-gecici')
    os.makedirs(gecici, exist_ok=True)

    ana, arm = ice_aktar(ham)
    tris0 = sum(len(p.vertices) - 2 for p in ana.data.polygons)
    img = doku_goruntusu(ana)
    print('köşe kaynaklama (önce, sonra):', kaynakla(ana))
    print(f'ham: {len(ana.data.polygons)} yüz, {len(arm.pose.bones)} kemik, boy z {ana.dimensions.z:.3f} m, doku {img.size[0]}x{img.size[1]}')
    if kanit:
        os.makedirs(kanit, exist_ok=True)
        el_goruntusu(kanit, 'el-once', arm)

    # 2) fazla parmak
    if a['fazla_parmak']:
        for yan in (1, -1):
            n, bil = fazla_parmak_sil(ana, arm, yan)
            print(f'fazla parmak silindi: yan {yan:+d}, {n} köşe; {bil}')
        bpy.context.view_layer.update()
        if kanit:
            el_goruntusu(kanit, 'el-sonra', arm)
    agirlik_kaynak = kose_eklem_agirliklari(ana, arm)

    # 3) duruş
    durus_ver(arm, a)
    kemik_baslari = {}
    for yan in (1, -1):
        for ad in ('Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot'):
            kemik_baslari[(ad, yan)] = kemik_bul(arm, ad, yan).head.copy()
        kemik_baslari[('HandTail', yan)] = kemik_bul(arm, 'Hand', yan).tail.copy()
    for ad in ('Hips', 'Neck', 'Head'):
        kemik_baslari[(ad, 0)] = kemik_bul(arm, ad, 0).head.copy()
    pm = pisir(ana)

    # ölçek ve zemin: boy -> oyun birimi; ayak tabanı z=0; kalça-bilek orta çizgisi y=0
    zmin = min(v.co.z for v in pm.vertices)
    zmax = max(v.co.z for v in pm.vertices)
    s = a['boy'] / (zmax - zmin)
    kal_y = (kemik_baslari[('Hips', 0)].y + (kemik_baslari[('Foot', 1)].y + kemik_baslari[('Foot', -1)].y) / 2) / 2
    T = Matrix.Scale(s, 4) @ Matrix.Translation((0, -kal_y, -zmin))
    pm.transform(T)
    kemik_baslari = {k: T @ v for k, v in kemik_baslari.items()}
    print(f'ölçek {s:.3f} (ham boy {zmax - zmin:.3f} m -> {a["boy"]} birim), kalça y kayması {-kal_y:+.3f} m')

    # 4) parçalama
    ek = yuz_eklemleri(pm, agirlik_kaynak)
    etek = etek_yuzleri(pm, ek, a)
    normaller = normal_tablosu(pm)

    # eklem düğümleri (oyun koordinatı: x, y yukarı, z ön = Blender -y)
    def oyun(v):
        return (round(v.x, 3), round(v.z, 3), round(-v.y, 3))
    E = kemik_baslari
    liste = [('kok', None, (0, 0, 0)),
             ('kalca', 'kok', oyun(E[('Hips', 0)])),
             ('govde', 'kalca', oyun(E[('Hips', 0)])),
             ('bas', 'govde', oyun(E[('Neck', 0)]))]
    for yan in (1, -1):
        sg = 'Sag' if yan > 0 else 'Sol'
        liste += [('omuz' + sg, 'govde', oyun(E[('Arm', yan)])), ('kol' + sg, 'omuz' + sg, oyun(E[('Arm', yan)])),
                  ('dirsek' + sg, 'kol' + sg, oyun(E[('ForeArm', yan)])), ('el' + sg, 'dirsek' + sg, oyun(E[('Hand', yan)]))]
    for yan in (1, -1):
        sg = 'Sag' if yan > 0 else 'Sol'
        liste += [('bacak' + sg, 'kalca', oyun(E[('UpLeg', yan)])), ('diz' + sg, 'bacak' + sg, oyun(E[('Leg', yan)])),
                  ('bilek' + sg, 'diz' + sg, oyun(E[('Foot', yan)]))]
    A.malzeme_seti()
    A.eklemleri_kur(liste)
    mat = doku_malzemesi(img, a['doku'], gecici)
    sayac = {}
    for eklem in sorted(set(ek)):
        yuzler = {i for i, e in enumerate(ek) if e == eklem} | etek.get(eklem, set())
        oz = {i for i, e in enumerate(ek) if e == eklem}
        pmesh = parca_ag(pm, yuzler, oz, 'm_' + eklem, normaller)
        pmesh.materials.append(mat)
        o = bpy.data.objects.new('m_' + eklem, pmesh)
        bpy.context.collection.objects.link(o)
        e = A._eklem[eklem]
        o.parent = e
        o.matrix_parent_inverse = e.matrix_world.inverted()
        A._parca[eklem].append((o, True))
        sayac[eklem] = (sum(1 for x in ek if x == eklem), len(etek.get(eklem, ())))
    print('parçalar (yüz, etek yüzü):', sayac)
    if any(e not in A._eklem for e in sayac):
        raise SystemExit('tanınmayan eklem: ' + str([e for e in sayac if e not in A._eklem]))

    # 5) göz ve silah tutamağı düğümleri
    bv = BVHTree.FromBMesh(_bm_den(pm))
    gx, gz = a['goz']
    for yan, ad in ((1, 'goz_sag'), (-1, 'goz_sol')):
        p0 = T @ Vector((yan * gx, -1.0, gz))        # ham model -Y'ye bakar: ışın önden (-Y) arkaya (+Y)
        hit = bv.ray_cast(p0, Vector((0, 1, 0)))
        y = hit[0].y if hit[0] else (T @ Vector((0, -0.12, 0))).y
        A.bos(ad, (round(p0.x, 3), round(p0.z, 3), round(-y - 0.5, 3)), 'bas')
    W = E[('Hand', 1)]
    A.bos('silah_tutamak', oyun(W + (E[('HandTail', 1)] - W) * 0.25), 'elSag')   # avuç ortası: bilekten el kemiği boyunun dörtte biri
    A.bitir(kontur_kalin=a['kontur_kalin'], kontur_oran=a['kontur_oran'])
    # ham ağ, armatür ve ham malzeme/dokular çıkışa girmez
    bpy.data.objects.remove(ana)
    bpy.data.objects.remove(arm)
    for m_ in [m_ for m_ in bpy.data.materials if m_.name != 'ten_doku' and m_.users == 0 or m_.name.startswith('Material_')]:
        bpy.data.materials.remove(m_)
    for i_ in [i_ for i_ in bpy.data.images if i_.name != 'ten_doku']:
        bpy.data.images.remove(i_)

    # 6) çıkış
    os.makedirs(os.path.dirname(cikis), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type in ('MESH', 'EMPTY'):
            o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=cikis, export_format='GLB', use_selection=True, export_apply=False, export_yup=True,
                              export_materials='EXPORT', export_image_format='AUTO', export_cameras=False, export_lights=False,
                              export_extras=True, export_animations=False, export_draco_mesh_compression_enable=False)
    gorunen = A.ucgen_say()
    print(f'GLB {os.path.relpath(cikis, KOK)}: {os.path.getsize(cikis)} bayt, görünür üçgen (kontur dahil) {gorunen}, ham {tris0}')
    if arg.get('onizle'):
        os.makedirs(arg['onizle'], exist_ok=True)
        glb_onizle(cikis, os.path.join(arg['onizle'], 'o'))


def _bm_den(me):
    bm = bmesh.new()
    bm.from_mesh(me)
    return bm


if __name__ == '__main__':
    main()
