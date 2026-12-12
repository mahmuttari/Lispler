// Hayalet Avcıları YUZ3B (10 Aralık 2026): boss sprite fırınlayıcısı (araclar/boss_kare.mjs --yuz3b) için 3B yüz ifadesi takımı.
// Yüz bulma kamerasının bulduğu göz/ağız noktalarından modele ışın atılır; gözler, kapaklar, kaş/ağız tüpleri ve ağız oyuğu
// modelin yüzeyine oturan gerçek 3B parçalar olarak kurulur. THREE parametre olarak gelir (tarayıcı ve Node sınaması aynı kodu kullanır).
// Belirlenimci: rastgele sayı ve saat kullanılmaz. Tasarım: yüz koordinatı (u sağa, v yukarı, birim = göz arası d).
export const IFADE_3B = {
    bekle: [
        { tur: 'goz', u: -0.5, v: 0 },
        { tur: 'cizgi', noktalar: [[-0.80, 0.52], [-0.56, 0.66], [-0.28, 0.58]], k: 0.07 },
        { tur: 'cizgi', noktalar: [[0.24, -0.04], [0.50, 0.16], [0.77, -0.06]], k: 0.07 },
        { tur: 'cizgi', noktalar: [[-0.25, -0.44], [0.06, -0.62], [0.42, -0.42]], k: 0.07 }
    ],
    kovala: [
        { tur: 'goz', u: -0.5, v: 0 },
        { tur: 'goz', u: 0.5, v: 0 },
        { tur: 'cizgi', noktalar: [[-0.76, 0.58], [-0.44, 0.44], [-0.14, 0.26]], k: 0.11 }, // göz kubbesinin (GOZ_R) dışında
        { tur: 'cizgi', noktalar: [[0.76, 0.58], [0.44, 0.44], [0.14, 0.26]], k: 0.11 },
        { tur: 'cizgi', noktalar: [[-0.20, -0.66], [0, -0.54], [0.20, -0.66]], k: 0.07 }
    ],
    kirp: [
        { tur: 'cizgi', noktalar: [[-0.77, -0.04], [-0.50, 0.16], [-0.24, -0.04]], k: 0.07 },
        { tur: 'cizgi', noktalar: [[0.24, -0.04], [0.50, 0.16], [0.77, -0.06]], k: 0.07 },
        { tur: 'cizgi', noktalar: [[-0.80, 0.52], [-0.56, 0.66], [-0.28, 0.58]], k: 0.07 },
        { tur: 'cizgi', noktalar: [[-0.38, -0.44], [0, -0.62], [0.38, -0.44]], k: 0.07 }
    ],
    aci: [
        { tur: 'cizgi', noktalar: [[-0.78, 0.14], [-0.36, 0.0], [-0.78, -0.14]], k: 0.08, keskin: true },
        { tur: 'cizgi', noktalar: [[0.78, 0.14], [0.36, 0.0], [0.78, -0.14]], k: 0.08, keskin: true },
        { tur: 'cizgi', noktalar: [[-0.72, 0.44], [-0.50, 0.56], [-0.24, 0.64]], k: 0.07 },
        { tur: 'cizgi', noktalar: [[0.72, 0.44], [0.50, 0.56], [0.24, 0.64]], k: 0.07 },
        { tur: 'oyuk', u: 0, v: -0.56, en: 0.72, boy: 0.60 }
    ],
    ofke: [
        { tur: 'goz', u: -0.5, v: 0 },
        { tur: 'goz', u: 0.5, v: 0 },
        { tur: 'kapak', u: -0.5, v: 0, kapanma: 0.40, egim: -0.38 },
        { tur: 'kapak', u: 0.5, v: 0, kapanma: 0.40, egim: 0.38 },
        { tur: 'cizgi', noktalar: [[-0.86, 0.60], [-0.50, 0.44], [-0.14, 0.24]], k: 0.13 }, // kapağın hemen üstünde (altında kalmasın)
        { tur: 'cizgi', noktalar: [[0.86, 0.60], [0.50, 0.44], [0.14, 0.24]], k: 0.13 },
        { tur: 'cizgi', noktalar: [[-0.32, -0.66], [0, -0.50], [0.32, -0.66]], k: 0.08 }
    ]
};

// Göz yarıçapı (d birimi). Kapak aynı yarıçapı kullanır.
export const GOZ_R = 0.37;

export function yuzKoordinatPiksel(u, v, orta, d, aci) {
    const cos = Math.cos(aci);
    const sin = Math.sin(aci);
    const px = orta[0] + cos * u * d + sin * v * d;
    const py = orta[1] + sin * u * d - cos * v * d;
    return [px, py];
}

export function yuz3bKur(THREE, b) {
    const { hedefler, ebeveyn, pikselDunya, zBas, dW, orta, d, aci, tenRenk, gradyan, itme } = b;

    // Parçalar DÜNYA koordinatında kurulur; her ifade grubu ebeveynin şu anki dünya dönüşümünün tersini taşır.
    // Böylece ebeveyn (ic) sonra dönse/eğilse de yüz modele yapışık kalır (ic.rotation.y = π durumu dahil).
    ebeveyn.updateMatrixWorld(true);
    const tersDunya = ebeveyn.matrixWorld.clone().invert();

    const isin = new THREE.Raycaster();
    const yon = new THREE.Vector3(0, 0, -1);
    const komsuSapma = 0.06;
    const onTaraftan = new THREE.Vector3(0, 0, 1);
    const sifirVektor = new THREE.Vector3();
    const geciciMat4 = new THREE.Matrix4();
    const geciciQuat = new THREE.Quaternion();
    const geciciVec3 = new THREE.Vector3();
    const geciciVec3_2 = new THREE.Vector3();
    const geciciColor = new THREE.Color();

    const tani = { parca: 0, iskalanan: 0 };
    const tintMalzemeler = [];

    function yuzeyNokta(u, v) {
        const [px, py] = yuzKoordinatPiksel(u, v, orta, d, aci);
        const { x, y } = pikselDunya(px, py);
        isin.set(new THREE.Vector3(x, y, zBas), yon);
        const carpmalar = isin.intersectObjects(hedefler, false);
        if (carpmalar.length === 0) return null;
        const carpisma = carpmalar[0];
        const p = carpisma.point.clone();

        const pL = yuzeyNoktaHam(u - komsuSapma, v);
        const pR = yuzeyNoktaHam(u + komsuSapma, v);
        const pD = yuzeyNoktaHam(u, v - komsuSapma);
        const pU = yuzeyNoktaHam(u, v + komsuSapma);

        let n;
        if (pL && pR && pD && pU) {
            geciciVec3.subVectors(pR, pL);
            geciciVec3_2.subVectors(pU, pD);
            n = new THREE.Vector3().crossVectors(geciciVec3, geciciVec3_2).normalize();
        } else if (carpisma.face && carpisma.object) {
            n = carpisma.face.normal.clone();
            carpisma.object.matrixWorld.decompose(sifirVektor, geciciQuat, geciciVec3);
            geciciMat4.makeRotationFromQuaternion(geciciQuat);
            n.applyMatrix4(geciciMat4).normalize();
        } else {
            n = new THREE.Vector3(0, 0, 1);
        }

        if (n.z < 0) n.negate();
        if (n.z < 0.2) {
            n.lerp(onTaraftan, 0.5).normalize();
        }
        return { p, n };
    }

    function yuzeyNoktaHam(u, v) {
        const [px, py] = yuzKoordinatPiksel(u, v, orta, d, aci);
        const { x, y } = pikselDunya(px, py);
        isin.set(new THREE.Vector3(x, y, zBas), yon);
        const carpmalar = isin.intersectObjects(hedefler, false);
        if (carpmalar.length === 0) return null;
        return carpmalar[0].point.clone();
    }

    function cerceve(n) {
        const w = new THREE.Vector3(Math.cos(aci), -Math.sin(aci), 0);
        const x = w.clone().sub(n.clone().multiplyScalar(n.dot(w))).normalize();
        const y = new THREE.Vector3().crossVectors(n, x);
        const z = n.clone();
        geciciMat4.makeBasis(x, y, z);
        return new THREE.Quaternion().setFromRotationMatrix(geciciMat4);
    }

    function olusturGoz(u, v, r = GOZ_R) {
        const yn = yuzeyNokta(u, v);
        if (!yn) return null;
        const { p, n } = yn;
        const q = cerceve(n);
        const R = r * d * dW;
        const merkez = p.clone().sub(n.clone().multiplyScalar(0.25 * R));
        const grp = new THREE.Group();

        const kubbeGeo = new THREE.SphereGeometry(R, 32, 16);
        const kubbeMat = new THREE.MeshToonMaterial({
            color: 0xffd51c,
            emissive: 0x8a5a00,
            emissiveIntensity: 1,
            gradientMap: gradyan
        });
        const kubbe = new THREE.Mesh(kubbeGeo, kubbeMat);
        kubbe.position.copy(merkez);
        kubbe.quaternion.copy(q);
        kubbe.scale.set(1, 1, 0.55);
        kubbe.frustumCulled = false;
        grp.add(kubbe);
        tani.parca++;

        const halkGeo = new THREE.SphereGeometry(R * 1.13, 32, 16);
        const halkMat = new THREE.MeshToonMaterial({
            color: 0xc2501a,
            emissive: 0x8a3400, // 2B çizimdeki turuncu ışıma: gölgede kahverengi halka gibi koyulaşmasın
            emissiveIntensity: 1,
            gradientMap: gradyan
        });
        const halk = new THREE.Mesh(halkGeo, halkMat);
        halk.position.copy(p.clone().sub(n.clone().multiplyScalar(0.30 * R)));
        halk.quaternion.copy(q);
        halk.scale.set(1, 1, 0.50);
        halk.frustumCulled = false;
        grp.add(halk);
        tani.parca++;

        const parlakGeo = new THREE.SphereGeometry(R * 0.17, 12, 8);
        const parlakMat = new THREE.MeshToonMaterial({
            color: 0xffffff,
            emissive: 0xffffff,
            emissiveIntensity: 0.6,
            gradientMap: gradyan
        });
        const parlak = new THREE.Mesh(parlakGeo, parlakMat);
        geciciVec3.set(-0.35 * R, 0.35 * R, 0.42 * R);
        geciciVec3.applyQuaternion(q).add(merkez);
        parlak.position.copy(geciciVec3);
        parlak.quaternion.copy(q);
        parlak.frustumCulled = false;
        grp.add(parlak);
        tani.parca++;

        const konturGeo = halkGeo.clone();
        const posAttr = konturGeo.getAttribute('position');
        const normAttr = konturGeo.getAttribute('normal');
        for (let i = 0; i < posAttr.count; i++) {
            geciciVec3.fromBufferAttribute(posAttr, i);
            geciciVec3_2.fromBufferAttribute(normAttr, i);
            // kontur kalınlığı göz boyuna bağlı (boss boyuna bağlı itme büyük şapkalı boss'larda gözlük gibi kalın halka çiziyordu)
            geciciVec3.addScaledVector(geciciVec3_2, Math.min(itme * 0.6, R * 0.06));
            posAttr.setXYZ(i, geciciVec3.x, geciciVec3.y, geciciVec3.z);
        }
        konturGeo.computeVertexNormals();
        const konturMat = new THREE.MeshBasicMaterial({
            color: 0x1a1020,
            side: THREE.BackSide
        });
        const kontur = new THREE.Mesh(konturGeo, konturMat);
        kontur.position.copy(halk.position);
        kontur.quaternion.copy(q);
        kontur.scale.copy(halk.scale);
        kontur.frustumCulled = false;
        grp.add(kontur);
        tani.parca++;

        return grp;
    }

    function olusturKapak(u, v, r = GOZ_R, kapanma = 0.40, egim = 0) {
        const yn = yuzeyNokta(u, v);
        if (!yn) return null;
        const { p, n } = yn;
        const q = cerceve(n);
        const R = r * d * dW;
        const theta = Math.acos(1 - 2 * kapanma);
        const geo = new THREE.SphereGeometry(R * 1.07, 32, 16, 0, Math.PI * 2, 0, theta);
        geciciColor.setRGB(tenRenk[0] / 255, tenRenk[1] / 255, tenRenk[2] / 255, THREE.SRGBColorSpace);
        const mat = new THREE.MeshToonMaterial({
            color: geciciColor,
            gradientMap: gradyan
        });
        tintMalzemeler.push(mat);
        const mesh = new THREE.Mesh(geo, mat);
        const merkez = p.clone().sub(n.clone().multiplyScalar(0.25 * R));
        mesh.position.copy(merkez);
        mesh.quaternion.copy(q);
        geciciQuat.setFromAxisAngle(new THREE.Vector3(0, 0, 1), egim);
        mesh.quaternion.multiply(geciciQuat);
        mesh.scale.set(1, 1, 0.62);
        mesh.frustumCulled = false;
        tani.parca++;
        return mesh;
    }

    function olusturCizgi(tanim) {
        const { noktalar, k = 0.07, keskin = false, kapali = false, renk = '#3a0c12' } = tanim;
        const ornekSayisi = kapali ? 48 : 32;
        const egriNoktalar = [];
        let iskalananOrnek = 0;

        // Yüz koordinatında örnek noktaları: köşeli çizgide her doğru parçası 12 adımda (köşeler korunur),
        // kavislerde denetim noktalarından geçen CatmullRom eğrisi eşit aralıkla örneklenir.
        const uvs = [];
        if (keskin) {
            for (let s = 0; s < noktalar.length - 1; s++) {
                const [u0, v0] = noktalar[s];
                const [u1, v1] = noktalar[s + 1];
                for (let i = 0; i < 12; i++) {
                    const a = i / 12;
                    uvs.push([u0 + (u1 - u0) * a, v0 + (v1 - v0) * a]);
                }
            }
            uvs.push(noktalar[noktalar.length - 1]);
        } else {
            const uvEgri = new THREE.CatmullRomCurve3(noktalar.map(([u, v]) => new THREE.Vector3(u, v, 0)), kapali);
            const ornek = uvEgri.getSpacedPoints(ornekSayisi);
            if (kapali) ornek.pop(); // kapalı eğride son nokta ilkinin tekrarı
            for (const q of ornek) uvs.push([q.x, q.y]);
        }
        for (const [u, v] of uvs) {
            const yn = yuzeyNokta(u, v);
            if (!yn) { iskalananOrnek++; continue; }
            const rt = (k / 2) * d * dW;
            const pYerel = yn.p.clone().addScaledVector(yn.n, 0.4 * rt);
            egriNoktalar.push(pYerel);
        }

        if (egriNoktalar.length < 2) {
            tani.iskalanan++;
            return null;
        }
        tani.iskalanan += iskalananOrnek;

        let egri;
        if (keskin) {
            egri = new THREE.CurvePath();
            for (let i = 0; i < egriNoktalar.length - 1; i++) {
                egri.add(new THREE.LineCurve3(egriNoktalar[i], egriNoktalar[i + 1]));
            }
            if (kapali && egriNoktalar.length > 2) {
                egri.add(new THREE.LineCurve3(egriNoktalar[egriNoktalar.length - 1], egriNoktalar[0]));
            }
        } else {
            egri = new THREE.CatmullRomCurve3(egriNoktalar, kapali);
        }

        const rt = (k / 2) * d * dW;
        const tupGeo = new THREE.TubeGeometry(egri, 64, rt, 8, kapali);
        geciciColor.set(renk);
        const tupMat = new THREE.MeshToonMaterial({ color: geciciColor, gradientMap: gradyan });
        const tup = new THREE.Mesh(tupGeo, tupMat);
        tup.frustumCulled = false;
        tani.parca++;

        const grp = new THREE.Group();
        grp.add(tup);

        if (!kapali) {
            const ucuGeo = new THREE.SphereGeometry(rt, 8, 6);
            const ucuMat = new THREE.MeshToonMaterial({ color: geciciColor, gradientMap: gradyan });
            const bas = egri.getPoint(0);
            const son = egri.getPoint(1);
            const ucu1 = new THREE.Mesh(ucuGeo, ucuMat);
            ucu1.position.copy(bas);
            ucu1.frustumCulled = false;
            grp.add(ucu1);
            tani.parca++;
            const ucu2 = new THREE.Mesh(ucuGeo, ucuMat);
            ucu2.position.copy(son);
            ucu2.frustumCulled = false;
            grp.add(ucu2);
            tani.parca++;
        }
        return grp;
    }

    function olusturOyuk(u, v, en = 0.72, boy = 0.60) {
        const grp = new THREE.Group();
        let basarili = false;

        const dudakTanim = {
            tur: 'cizgi',
            noktalar: [],
            k: 0.08,
            kapali: true,
            renk: '#3a0c12'
        };
        for (let i = 0; i < 48; i++) {
            const a = (i / 48) * Math.PI * 2;
            const uu = u + (en / 2) * Math.cos(a);
            const vv = v + (boy / 2) * Math.sin(a);
            dudakTanim.noktalar.push([uu, vv]);
        }
        const dudak = olusturCizgi(dudakTanim);
        if (dudak) { grp.add(dudak); basarili = true; }

        const icYn = yuzeyNokta(u, v);
        if (icYn) {
            const { p, n } = icYn;
            const q = cerceve(n);
            const geo = new THREE.SphereGeometry(1, 24, 12);
            geciciColor.set('#5c0f1c');
            const mat = new THREE.MeshToonMaterial({
                color: geciciColor,
                gradientMap: gradyan,
                polygonOffset: true,
                polygonOffsetFactor: -2,
                polygonOffsetUnits: -2
            });
            const mesh = new THREE.Mesh(geo, mat);
            const sx = (en / 2) * 0.92 * d * dW;
            const sy = (boy / 2) * 0.92 * d * dW;
            const sz = 0.04 * d * dW;
            mesh.scale.set(sx, sy, sz);
            mesh.position.copy(p.clone().addScaledVector(n, 0.01 * d * dW));
            mesh.quaternion.copy(q);
            mesh.frustumCulled = false;
            grp.add(mesh);
            tani.parca++;
            basarili = true;
        }

        const dilYn = yuzeyNokta(u, v - 0.20 * boy);
        if (dilYn) {
            const { p, n } = dilYn;
            const q = cerceve(n);
            const geo = new THREE.SphereGeometry(1, 24, 12);
            geciciColor.set('#f08aa0');
            const mat = new THREE.MeshToonMaterial({
                color: geciciColor,
                gradientMap: gradyan,
                polygonOffset: true,
                polygonOffsetFactor: -3,
                polygonOffsetUnits: -3
            });
            const mesh = new THREE.Mesh(geo, mat);
            const sx = 0.36 * en * d * dW;
            const sy = 0.24 * boy * d * dW;
            const sz = 0.05 * d * dW;
            mesh.scale.set(sx, sy, sz);
            mesh.position.copy(p.clone().addScaledVector(n, 0.03 * d * dW));
            mesh.quaternion.copy(q);
            mesh.frustumCulled = false;
            grp.add(mesh);
            tani.parca++;
            basarili = true;
        }

        return basarili ? grp : null;
    }

    const solGoz = yuzeyNokta(-0.5, 0);
    const sagGoz = yuzeyNokta(0.5, 0);
    if (!solGoz || !sagGoz) return null;

    const gruplar = {};
    for (const ad of ['bekle', 'kovala', 'kirp', 'aci', 'ofke']) {
        const g = new THREE.Group();
        g.name = 'yuz3b-' + ad;
        g.visible = false;
        g.matrixAutoUpdate = false;
        g.matrix.copy(tersDunya);
        ebeveyn.add(g);
        gruplar[ad] = g;
    }

    for (const [ad, parcalar] of Object.entries(IFADE_3B)) {
        const g = gruplar[ad];
        for (const p of parcalar) {
            let mesh = null;
            switch (p.tur) {
                case 'goz': mesh = olusturGoz(p.u, p.v, p.r); break;
                case 'kapak': mesh = olusturKapak(p.u, p.v, p.r, p.kapanma, p.egim); break;
                case 'cizgi': mesh = olusturCizgi(p); break;
                case 'oyuk': mesh = olusturOyuk(p.u, p.v, p.en, p.boy); break;
            }
            if (mesh) g.add(mesh);
        }
    }

    return { gruplar, tintMalzemeler, tani };
}
