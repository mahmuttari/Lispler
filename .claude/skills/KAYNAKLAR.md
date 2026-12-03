# Oyun geliştirme becerileri (24 Kasım 2026)

Kullanıcının isteği: oyun tasarımıyla ilgili bütün beceri ve araçlar kurulsun. Her beceri kurulmadan önce `skillspector scan <yol> --no-llm` ile tarandı; yalnız düşük riskli (LOW) olanlar alındı. Lisanslar `_lisanslar/` klasöründe.

| Beceri | Kaynak | Lisans | Tarama puanı |
|---|---|---|---|
| threejs-animation | github.com/cloudai-x/threejs-skills | MIT License | 0/100 |
| threejs-fundamentals | github.com/cloudai-x/threejs-skills | MIT License | 0/100 |
| threejs-geometry | github.com/cloudai-x/threejs-skills | MIT License | 0/100 |
| threejs-lighting | github.com/cloudai-x/threejs-skills | MIT License | 0/100 |
| threejs-materials | github.com/cloudai-x/threejs-skills | MIT License | 0/100 |
| threejs-performance | github.com/cloudai-x/threejs-skills | MIT License | 0/100 |
| threejs-shaders | github.com/cloudai-x/threejs-skills | MIT License | 0/100 |
| threejs-textures | github.com/cloudai-x/threejs-skills | MIT License | 0/100 |
| threejs-asset-pipeline | github.com/cloudai-x/threejs-skills | MIT License | 12/100 |
| threejs-loaders | github.com/cloudai-x/threejs-skills | MIT License | 0/100 |
| threejs-postprocessing | github.com/cloudai-x/threejs-skills | MIT License | 0/100 |
| threejs-game-ui-designer | github.com/majidmanzarpour/threejs-game-skills | MIT License | 0/100 |
| threejs-debug-profiler | github.com/majidmanzarpour/threejs-game-skills | MIT License | 7/100 |
| threejs-qa-release | github.com/majidmanzarpour/threejs-game-skills | MIT License | 12/100 |
| threejs-aaa-graphics-builder | github.com/majidmanzarpour/threejs-game-skills | MIT License | 0/100 |
| game-ui-ux | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| threejs-gltf-loading | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 12/100 |
| blender-modeling | github.com/roble3/cc-blender-skill | MIT License | 3/100 |
| blender-materials | github.com/roble3/cc-blender-skill | MIT License | 0/100 |
| blender-export | github.com/roble3/cc-blender-skill | MIT License | 4/100 |
| blender-animation | github.com/roble3/cc-blender-skill | MIT License | 0/100 |
| blender-uv-texturing | github.com/roble3/cc-blender-skill | MIT License | 0/100 |
| blender-lighting | github.com/roble3/cc-blender-skill | MIT License | 0/100 |
| blender-web-pipeline | github.com/freshtechbro/claudedesignskills | MIT License | 7/100 |


# Eklenen beceriler (29 Kasım 2026)

Kullanıcının iki paketi: (1) gamedev-skills/awesome-gamedev-agent-skills (beceriler kendi deposundadır; Unity/Unreal/Godot/Roblox/Bevy vb. motora özgü olanlar alınmadı), (2) arjun988/blender-skills (blender-director içeren paket; ilk sürümü ~24 beceriydi, şimdi 94). Aynı adlı çakışma yok; blender-pro-* öneki mevcut blender-animation/lighting/materials ile karışmasın diye verildi. Bütün blender-* becerilerin ortak kaynakları `_blender-references/` klasöründedir (özgün `references/`; SKILL.md içindeki `../references/` yolları buna çevrildi, SKILL.md name alanı klasör adına eşitlendi). Tarama: `skillspector scan --no-llm`. `_blender-references`te tarayıcının iki yanlış alarmı (araç şemasını okuma cümlesi, Δ simgesi) ve depoda olmayan mcp.json/docs yolu gösteren bir satır elle sadeleştirildi; yeniden taramada 0/100.

| Beceri | Kaynak | Lisans | Tarama puanı |
|---|---|---|---|
| ai-behavior-trees-utility-ai | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| audio-design | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| camera-systems | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| game-ai | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| game-feel | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| input-systems | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| level-design | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| performance-optimization | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| physics-tuning | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| procedural-gen | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| save-systems | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 6/100 |
| shader-programming | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| roguelike | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| rpg | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 0/100 |
| threejs-materials-lighting | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 7/100 |
| threejs-scene-setup | github.com/gamedev-skills/awesome-gamedev-agent-skills | Apache License | 10/100 |
| blender-asset-optimization | github.com/arjun988/blender-skills (özgün ad: asset-optimization) | MIT License | 0/100 |
| blender-cartoon-style | github.com/arjun988/blender-skills (özgün ad: cartoon-style) | MIT License | 0/100 |
| blender-character-artist | github.com/arjun988/blender-skills (özgün ad: character-artist) | MIT License | 0/100 |
| blender-chibi-style | github.com/arjun988/blender-skills (özgün ad: chibi-style) | MIT License | 0/100 |
| blender-collision-proxy | github.com/arjun988/blender-skills (özgün ad: collision-proxy) | MIT License | 0/100 |
| blender-cozy-wholesome-mood | github.com/arjun988/blender-skills (özgün ad: cozy-wholesome-mood) | MIT License | 0/100 |
| blender-creature-artist | github.com/arjun988/blender-skills (özgün ad: creature-artist) | MIT License | 0/100 |
| blender-director | github.com/arjun988/blender-skills (özgün ad: director) | MIT License | 0/100 |
| blender-environment-artist | github.com/arjun988/blender-skills (özgün ad: environment-artist) | MIT License | 0/100 |
| blender-export-pipeline | github.com/arjun988/blender-skills (özgün ad: export-pipeline) | MIT License | 0/100 |
| blender-geometry-nodes | github.com/arjun988/blender-skills (özgün ad: geometry-nodes) | MIT License | 0/100 |
| blender-hard-surface | github.com/arjun988/blender-skills (özgün ad: hard-surface) | MIT License | 0/100 |
| blender-lod-pipeline | github.com/arjun988/blender-skills (özgün ad: lod-pipeline) | MIT License | 0/100 |
| blender-lowpoly-style | github.com/arjun988/blender-skills (özgün ad: lowpoly-style) | MIT License | 0/100 |
| blender-modeler | github.com/arjun988/blender-skills (özgün ad: modeler) | MIT License | 0/100 |
| blender-pro-animation | github.com/arjun988/blender-skills (özgün ad: animation) | MIT License | 0/100 |
| blender-pro-lighting | github.com/arjun988/blender-skills (özgün ad: lighting) | MIT License | 0/100 |
| blender-pro-materials | github.com/arjun988/blender-skills (özgün ad: materials) | MIT License | 0/100 |
| blender-procedural-modeling | github.com/arjun988/blender-skills (özgün ad: procedural-modeling) | MIT License | 0/100 |
| blender-prop-artist | github.com/arjun988/blender-skills (özgün ad: prop-artist) | MIT License | 0/100 |
| blender-qa-review | github.com/arjun988/blender-skills (özgün ad: qa-review) | MIT License | 7/100 |
| blender-rendering | github.com/arjun988/blender-skills (özgün ad: rendering) | MIT License | 0/100 |
| blender-retopology | github.com/arjun988/blender-skills (özgün ad: retopology) | MIT License | 0/100 |
| blender-rigging | github.com/arjun988/blender-skills (özgün ad: rigging) | MIT License | 0/100 |
| blender-scene-assembly | github.com/arjun988/blender-skills (özgün ad: scene-assembly) | MIT License | 7/100 |
| blender-set-dressing | github.com/arjun988/blender-skills (özgün ad: set-dressing) | MIT License | 0/100 |
| blender-stylized-style | github.com/arjun988/blender-skills (özgün ad: stylized-style) | MIT License | 0/100 |
| blender-texture-workflow | github.com/arjun988/blender-skills (özgün ad: texture-workflow) | MIT License | 0/100 |
| blender-uv-workflow | github.com/arjun988/blender-skills (özgün ad: uv-workflow) | MIT License | 0/100 |
| blender-vegetation-artist | github.com/arjun988/blender-skills (özgün ad: vegetation-artist) | MIT License | 0/100 |
| blender-vfx-fx | github.com/arjun988/blender-skills (özgün ad: vfx-fx) | MIT License | 0/100 |
| _blender-references (ortak kaynak, beceri değil) | github.com/arjun988/blender-skills | MIT License | 0/100 |

Alınmayanlar: create-game-assets (39/100), game-docs (50/100), tower-defense (33/100) tarama MEDIUM/HIGH; dialogue-systems, survival-crafting, prototype-fast, card-game, visual-novel, platformer, puzzle, fps-shooter, phaser-*, pixijs-rendering, game-jam, itch-publish, steam-publish işimize uymadığı için; blender deposundan kalan ~60 tür/stil/motor becerisi (anime, horror, genre-*, unreal/unity/godot-export vb.) gereksiz olduğu için.
