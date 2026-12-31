# -*- coding: utf-8 -*-
"""Meshy GLB -> oyun kartı için küçük GLB (poz_kart_cevir)."""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

KOK = Path(__file__).resolve().parent.parent


def _hata(mesaj):
    raise SystemExit("HATA: " + mesaj)


def _bayt_oku(buf, ofs, n):
    return buf[ofs:ofs + n]


def glb_oku(yol):
    """GLB dosyasını (json, bin) olarak döndürür."""
    try:
        veri = Path(yol).read_bytes()
    except OSError as e:
        _hata(f"giriş okunamadı: {yol} ({e})")
    if len(veri) < 12:
        _hata("GLB çok kısa")
    magic, surum, uzunluk = struct.unpack_from("<4sII", veri, 0)
    if magic != b"glTF":
        _hata("GLB magic hatalı")
    if surum != 2:
        _hata(f"GLB sürümü desteklenmiyor: {surum}")
    ofs = 12
    js = None
    bn = b""
    while ofs + 8 <= len(veri):
        clen, ctype = struct.unpack_from("<II", veri, ofs)
        ofs += 8
        parca = veri[ofs:ofs + clen]
        ofs += clen
        if ctype == 0x4E4F534A:
            js = json.loads(parca.decode("utf-8"))
        elif ctype == 0x004E4942:
            bn = parca
    if js is None:
        _hata("GLB JSON yığını yok")
    return js, bn


def _mat4_carp(a, b):
    return a @ b


def _trs_matris(node):
    m = np.eye(4, dtype=np.float64)
    if "matrix" in node:
        m = np.array(node["matrix"], dtype=np.float64).reshape(4, 4).T
        return m
    t = np.array(node.get("translation", [0, 0, 0]), dtype=np.float64)
    r = np.array(node.get("rotation", [0, 0, 0, 1]), dtype=np.float64)
    s = np.array(node.get("scale", [1, 1, 1]), dtype=np.float64)
    x, y, z, w = r
    rot = np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ], dtype=np.float64)
    m[:3, :3] = rot * s[None, :]
    m[:3, 3] = t
    return m


def dugum_matrisleri(js):
    """Her düğüm için dünya matrisi (kökten yürüyerek)."""
    nodes = js.get("nodes", [])
    n = len(nodes)
    yerel = [_trs_matris(nd) for nd in nodes]
    dunya = [None] * n
    scene_idx = js.get("scene", 0)
    scenes = js.get("scenes", [])
    kokler = scenes[scene_idx].get("nodes", []) if scenes else list(range(n))
    yigin = [(k, np.eye(4, dtype=np.float64)) for k in kokler]
    while yigin:
        i, ust = yigin.pop()
        if i < 0 or i >= n:
            continue
        m = _mat4_carp(ust, yerel[i])
        dunya[i] = m
        for c in nodes[i].get("children", []):
            yigin.append((c, m))
    for i in range(n):
        if dunya[i] is None:
            dunya[i] = yerel[i]
    return dunya


def _bilesen_tip(ct):
    return {5120: np.int8, 5121: np.uint8, 5122: np.int16,
            5123: np.uint16, 5125: np.uint32, 5126: np.float32}[ct]


def _tip_boyut(tip):
    return {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4,
            "MAT2": 4, "MAT3": 9, "MAT4": 16}[tip]


def _accessor_oku(js, bn, idx):
    acc = js["accessors"][idx]
    bv = js["bufferViews"][acc["bufferView"]]
    ct = acc["componentType"]
    tip = acc["type"]
    sayi = acc["count"]
    bilesen = _tip_boyut(tip)
    dt = np.dtype(_bilesen_tip(ct))
    bv_ofs = bv.get("byteOffset", 0)
    acc_ofs = acc.get("byteOffset", 0)
    stride = bv.get("byteStride", 0)
    eleman_boyut = dt.itemsize * bilesen
    if stride == 0:
        stride = eleman_boyut
    bas = bv_ofs + acc_ofs
    if stride == eleman_boyut:
        arr = np.frombuffer(bn, dtype=dt, count=sayi * bilesen, offset=bas)
        arr = arr.reshape(sayi, bilesen)
    else:
        arr = np.empty((sayi, bilesen), dtype=dt)
        for i in range(sayi):
            o = bas + i * stride
            arr[i] = np.frombuffer(bn, dtype=dt, count=bilesen, offset=o)
    return arr


def primitive_oku(js, bn, prim, matris):
    """Bir primitive'i dünya uzayında köşe/normal/uv/indis olarak döndürür."""
    attrs = prim.get("attributes", {})
    if "POSITION" not in attrs:
        return None
    pos = _accessor_oku(js, bn, attrs["POSITION"]).astype(np.float64)
    nrm = None
    if "NORMAL" in attrs:
        nrm = _accessor_oku(js, bn, attrs["NORMAL"]).astype(np.float64)
    uv = None
    if "TEXCOORD_0" in attrs:
        uv = _accessor_oku(js, bn, attrs["TEXCOORD_0"]).astype(np.float64)
    if "indices" in prim:
        idx = _accessor_oku(js, bn, prim["indices"]).reshape(-1).astype(np.int64)
    else:
        idx = np.arange(pos.shape[0], dtype=np.int64)
    # dünya dönüşümü
    R = matris[:3, :3]
    T = matris[:3, 3]
    pos = pos @ R.T + T
    if nrm is not None:
        try:
            N = np.linalg.inv(R).T
        except np.linalg.LinAlgError:
            N = R
        nrm = nrm @ N.T
        uz = np.linalg.norm(nrm, axis=1, keepdims=True)
        uz[uz == 0] = 1.0
        nrm = nrm / uz
    return pos, nrm, uv, idx


def _alan_normalleri(pos, idx):
    """Alan ağırlıklı köşe normalleri."""
    n = pos.shape[0]
    acc = np.zeros((n, 3), dtype=np.float64)
    if idx.size == 0:
        return np.tile(np.array([0.0, 1.0, 0.0]), (n, 1))
    tri = idx.reshape(-1, 3)
    p0 = pos[tri[:, 0]]
    p1 = pos[tri[:, 1]]
    p2 = pos[tri[:, 2]]
    fn = np.cross(p1 - p0, p2 - p0)
    for k in range(3):
        np.add.at(acc, tri[:, k], fn)
    uz = np.linalg.norm(acc, axis=1, keepdims=True)
    sifir = (uz[:, 0] == 0)
    uz[uz == 0] = 1.0
    acc = acc / uz
    acc[sifir] = np.array([0.0, 1.0, 0.0])
    return acc


def birlestir(js, bn):
    """Tüm mesh düğümlerini tek ağda birleştirir; doku bilgisini de döndürür."""
    nodes = js.get("nodes", [])
    meshes = js.get("meshes", [])
    dunya = dugum_matrisleri(js)
    tum_pos = []
    tum_nrm = []
    tum_uv = []
    tum_idx = []
    taban = 0
    doku_bilgi = None
    for i, nd in enumerate(nodes):
        if "mesh" not in nd:
            continue
        mesh = meshes[nd["mesh"]]
        for prim in mesh.get("primitives", []):
            if prim.get("mode", 4) != 4:
                continue
            r = primitive_oku(js, bn, prim, dunya[i])
            if r is None:
                continue
            pos, nrm, uv, idx = r
            if nrm is None:
                nrm = _alan_normalleri(pos, idx)
            if uv is None:
                uv = np.zeros((pos.shape[0], 2), dtype=np.float64)
            tum_pos.append(pos)
            tum_nrm.append(nrm)
            tum_uv.append(uv)
            tum_idx.append(idx + taban)
            taban += pos.shape[0]
            if doku_bilgi is None:
                doku_bilgi = _doku_bul(js, prim)
    if not tum_pos:
        _hata("giriş GLB'de üçgen ağı bulunamadı")
    pos = np.concatenate(tum_pos, axis=0)
    nrm = np.concatenate(tum_nrm, axis=0)
    uv = np.concatenate(tum_uv, axis=0)
    idx = np.concatenate(tum_idx, axis=0)
    return pos, nrm, uv, idx, doku_bilgi


def _doku_bul(js, prim):
    mat_idx = prim.get("material")
    if mat_idx is None:
        return None
    mat = js["materials"][mat_idx]
    pbr = mat.get("pbrMetallicRoughness", {})
    bct = pbr.get("baseColorTexture")
    if not bct:
        return None
    tex = js["textures"][bct["index"]]
    img_idx = tex.get("source")
    if img_idx is None:
        return None
    img = js["images"][img_idx]
    if "bufferView" not in img:
        return None
    bv = js["bufferViews"][img["bufferView"]]
    return {"bufferView": bv, "mimeType": img.get("mimeType", "image/png")}


def olcekle_yerlestir(pos, nrm, boy):
    """Ölçekle, tabanı y=0'a, ayak ortasını x=z=0'a getir."""
    ymin = float(pos[:, 1].min())
    ymax = float(pos[:, 1].max())
    H = ymax - ymin
    if H <= 0:
        _hata("model yüksekliği sıfır")
    s = boy / H
    pos = pos * s
    nrm = nrm.copy()
    ymin = float(pos[:, 1].min())
    ymax = float(pos[:, 1].max())
    bant = ymin + 0.03 * (ymax - ymin)
    maske = pos[:, 1] <= bant
    if not np.any(maske):
        maske = np.ones(pos.shape[0], dtype=bool)
    cx = float((pos[maske, 0].min() + pos[maske, 0].max()) * 0.5)
    cz = float((pos[maske, 2].min() + pos[maske, 2].max()) * 0.5)
    pos = pos - np.array([cx, ymin, cz])
    return pos, nrm


def doku_kodla(doku_bilgi, bn, boyut):
    """baseColor dokusunu JPEG'e çevirir."""
    if doku_bilgi is None:
        _hata("baseColor dokusu bulunamadı")
    bv = doku_bilgi["bufferView"]
    ofs = bv.get("byteOffset", 0)
    uz = bv["byteLength"]
    ham = bn[ofs:ofs + uz]
    import io
    try:
        im = Image.open(io.BytesIO(ham))
        im = im.convert("RGB")
        im = im.resize((boyut, boyut), Image.LANCZOS)
        cik = io.BytesIO()
        im.save(cik, format="JPEG", quality=85, optimize=True, progressive=False)
        return cik.getvalue()
    except Exception as e:
        _hata(f"doku işlenemedi: {e}")


def kontur_kabugu(pos, idx, kontur, boy):
    """Kaynaşmış ağdan ters sarımlı dış kabuk üretir."""
    adim = 1e-4 * boy
    if adim <= 0:
        adim = 1e-6
    anahtar = np.round(pos / adim).astype(np.int64)
    _, ters, sayim = np.unique(anahtar, axis=0, return_inverse=True, return_counts=True)
    ters = ters.reshape(-1)
    yeni_pos = np.zeros((sayim.shape[0], 3), dtype=np.float64)
    np.add.at(yeni_pos, ters, pos)
    yeni_pos = yeni_pos / sayim[:, None]
    yeni_idx = ters[idx]
    tri = yeni_idx.reshape(-1, 3)
    gecerli = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])
    tri = tri[gecerli]
    if tri.size == 0:
        return yeni_pos, np.zeros((0,), dtype=np.int64)
    nrm = _alan_normalleri(yeni_pos, tri.reshape(-1))
    kabuk_pos = yeni_pos + nrm * kontur
    ters_tri = tri[:, [0, 2, 1]]
    return kabuk_pos, ters_tri.reshape(-1)


def _hizala4(n):
    return (n + 3) & ~3


def glb_yaz(yol, pos, nrm, uv, idx, kabuk_pos, kabuk_idx, jpeg, boy):
    """Çıkış GLB'sini yazar."""
    pos = pos.astype(np.float32)
    nrm = nrm.astype(np.float32)
    uv = uv.astype(np.float32)
    kabuk_pos = kabuk_pos.astype(np.float32)
    n_kose = pos.shape[0]
    if n_kose < 65536:
        idx_dt = np.uint16
        idx_ct = 5123
    else:
        idx_dt = np.uint32
        idx_ct = 5125
    idx = idx.astype(idx_dt)
    kabuk_idx = kabuk_idx.astype(idx_dt)

    bin_parcalar = []
    bv_list = []
    acc_list = []
    ofs = 0

    def ekle(bayt, target=None):
        nonlocal ofs
        pad = _hizala4(ofs) - ofs
        if pad:
            bin_parcalar.append(b"\x00" * pad)
            ofs += pad
        bv = {"buffer": 0, "byteOffset": ofs, "byteLength": len(bayt)}
        if target is not None:
            bv["target"] = target
        bv_list.append(bv)
        bin_parcalar.append(bayt)
        ofs += len(bayt)
        return len(bv_list) - 1

    # m_poz
    bv_pos = ekle(pos.tobytes(), 34962)
    bv_nrm = ekle(nrm.tobytes(), 34962)
    bv_uv = ekle(uv.tobytes(), 34962)
    bv_idx = ekle(idx.tobytes(), 34963)
    # kontur
    bv_kpos = ekle(kabuk_pos.tobytes(), 34962)
    bv_kidx = ekle(kabuk_idx.tobytes(), 34963)
    # doku
    bv_img = ekle(jpeg, None)

    def acc(bv, ct, tip, sayi, mn=None, mx=None):
        a = {"bufferView": bv, "componentType": ct, "count": int(sayi), "type": tip}
        if mn is not None:
            a["min"] = [float(x) for x in mn]
            a["max"] = [float(x) for x in mx]
        acc_list.append(a)
        return len(acc_list) - 1

    a_pos = acc(bv_pos, 5126, "VEC3", pos.shape[0], pos.min(axis=0), pos.max(axis=0))
    a_nrm = acc(bv_nrm, 5126, "VEC3", nrm.shape[0])
    a_uv = acc(bv_uv, 5126, "VEC2", uv.shape[0])
    a_idx = acc(bv_idx, idx_ct, "SCALAR", idx.size)
    a_kpos = acc(bv_kpos, 5126, "VEC3", kabuk_pos.shape[0], kabuk_pos.min(axis=0), kabuk_pos.max(axis=0))
    a_kidx = acc(bv_kidx, idx_ct, "SCALAR", kabuk_idx.size)

    js = {
        "asset": {"version": "2.0", "generator": "Hayalet Avcıları POZ2 poz_kart_cevir"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [
            {"name": "poz_kok", "children": [1, 2]},
            {"name": "m_poz", "mesh": 0},
            {"name": "kontur_poz", "mesh": 1},
        ],
        "meshes": [
            {"name": "m_poz", "primitives": [{
                "attributes": {"POSITION": a_pos, "NORMAL": a_nrm, "TEXCOORD_0": a_uv},
                "indices": a_idx, "material": 0, "mode": 4,
            }]},
            {"name": "kontur_poz", "primitives": [{
                "attributes": {"POSITION": a_kpos},
                "indices": a_kidx, "material": 1, "mode": 4,
            }]},
        ],
        "materials": [
            {"name": "ten_doku", "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 0},
                "metallicFactor": 0.0, "roughnessFactor": 0.9,
            }},
            {"name": "kontur", "pbrMetallicRoughness": {
                "baseColorFactor": [0.0103, 0.0052, 0.0284, 1.0],
                "metallicFactor": 0.0, "roughnessFactor": 1.0,
            }},
        ],
        "textures": [{"sampler": 0, "source": 0}],
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}],
        "images": [{"bufferView": bv_img, "mimeType": "image/jpeg"}],
        "accessors": acc_list,
        "bufferViews": bv_list,
        "buffers": [{"byteLength": 0}],
    }

    bin_veri = b"".join(bin_parcalar)
    pad = _hizala4(len(bin_veri)) - len(bin_veri)
    if pad:
        bin_veri += b"\x00" * pad
    js["buffers"][0]["byteLength"] = len(bin_veri)

    json_veri = json.dumps(js, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    jpad = _hizala4(len(json_veri)) - len(json_veri)
    if jpad:
        json_veri += b" " * jpad

    toplam = 12 + 8 + len(json_veri) + 8 + len(bin_veri)
    yol = Path(yol)
    yol.parent.mkdir(parents=True, exist_ok=True)
    with open(yol, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, toplam))
        f.write(struct.pack("<II", len(json_veri), 0x4E4F534A))
        f.write(json_veri)
        f.write(struct.pack("<II", len(bin_veri), 0x004E4942))
        f.write(bin_veri)
    return toplam


def main(argv):
    if len(argv) < 2:
        _hata("kullanım: poz_kart_cevir.py <kod> [giris=...] [cikis=...] [doku=1024] [boy=98] [kontur=0.7]")
    kod = argv[1]
    secenek = {"giris": None, "cikis": None, "doku": "1024", "boy": "98", "kontur": "0.7"}
    for a in argv[2:]:
        if "=" not in a:
            _hata(f"geçersiz argüman: {a}")
        k, v = a.split("=", 1)
        if k not in secenek:
            _hata(f"bilinmeyen anahtar: {k}")
        secenek[k] = v
    giris = Path(secenek["giris"]) if secenek["giris"] else KOK / "gorsel" / "hammeshy" / f"{kod}-30k.glb"
    cikis = Path(secenek["cikis"]) if secenek["cikis"] else KOK / "www" / "model" / f"avci-{kod}.glb"
    try:
        doku_boyut = int(secenek["doku"])
        boy = float(secenek["boy"])
        kontur = float(secenek["kontur"])
    except ValueError:
        _hata("sayısal argüman hatalı")
    if doku_boyut <= 0 or boy <= 0:
        _hata("doku ve boy pozitif olmalı")

    js, bn = glb_oku(giris)
    pos, nrm, uv, idx = birlestir(js, bn)[:4]
    doku_bilgi = birlestir.__wrapped__ if False else None  # yer tutucu değil
    # birlestir doku bilgisini de döndürür; yeniden çağırmadan al
    # (yukarıda dilimledik; doku için tekrar hesaplamak yerine saklayalım)
    # Basitlik için birlestir'i tekrar çağırıp doku bilgisini alıyoruz.
    _, _, _, _, doku_bilgi = birlestir(js, bn)

    giris_ucgen = idx.size // 3
    giris_kose = pos.shape[0]

    pos, nrm = olcekle_yerlestir(pos, nrm, boy)
    jpeg = doku_kodla(doku_bilgi, bn, doku_boyut)
    kabuk_pos, kabuk_idx = kontur_kabugu(pos, idx, kontur, boy)

    toplam = glb_yaz(cikis, pos, nrm, uv, idx, kabuk_pos, kabuk_idx, jpeg, boy)

    m_ucgen = idx.size // 3
    k_ucgen = kabuk_idx.size // 3
    doku_kb = max(1, len(jpeg) // 1024)
    glb_kb = max(1, toplam // 1024)
    print(f"POZ2 {kod}: giriş {giris_ucgen} üçgen / {giris_kose} köşe -> "
          f"m_poz {m_ucgen} üçgen, kontur {k_ucgen} üçgen, doku {doku_boyut}px {doku_kb} KB, "
          f"boy {boy:g}, GLB {glb_kb} KB -> {cikis}")


if __name__ == "__main__":
    main(sys.argv)
