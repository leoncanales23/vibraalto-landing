#!/usr/bin/env bash
set -euo pipefail

landing=public/index.html

test -f "$landing"
test -f public/favicon.svg
test -f public/release.json
test -f firebase.json

# ExoLeón commercial closer and secure VBC handoff.
grep -Fq '/exo/chat' "$landing"
grep -Fq '/exo/qualify' "$landing"
grep -Fq "var VBC='https://compute.vibraalto.cl'" "$landing"
if grep -Fq 'vbc-compute-layer.onrender.com' "$landing"; then
  echo 'ExoLeón must use the VBC router instead of a single backend'
  exit 1
fi
grep -Fq 'Digitalización PYME' "$landing"
grep -Fq 'Datos + Analytics' "$landing"
grep -Fq 'serviceContext' "$landing"
grep -Fq "userTurns<2" "$landing"
grep -Fq "track('exo_quick_prompt'" "$landing"
grep -Fq "track('exo_response_ms'" "$landing"
grep -Fq "className='exo-thinking'" "$landing"
grep -Fq "IntersectionObserver" "$landing"
grep -Fq "pnl.setAttribute('aria-busy','true')" "$landing"
test "$(grep -c 'button data-prompt=' "$landing")" -eq 6

# The restored attention field and the subtle holographic layer.
grep -Fq 'class="exo-led-map"' "$landing"
test "$(grep -c 'class="exo-led-trace' "$landing")" -eq 3
test "$(grep -c 'class="exo-led-node' "$landing")" -eq 6
test "$(grep -c 'class="exo-led-glint' "$landing")" -eq 3
grep -Fq 'class="exo-capsule-rig"' "$landing"
test "$(grep -c 'class="exo-gyro-ring' "$landing")" -eq 3
test "$(grep -c 'class="exo-orbit-beacon' "$landing")" -eq 2
test "$(grep -c 'class="exo-thruster' "$landing")" -eq 2
grep -Fq 'id="exo-orbit-state"' "$landing"
grep -Fq "setState('IMPULSO')" "$landing"
grep -Fq "event.key==='Enter'" "$landing"
grep -Fq 'prefers-reduced-motion:reduce' "$landing"

# DMF Academy keeps its commercial slide and adds an independent 3D gateway before the lab demo.
grep -Fq 'class="hero-slide hero-slide-dmf"' "$landing"
grep -Fq 'id="dmf-academy"' "$landing"
grep -Fq 'https://dmf.vibraalto.cl/#academy' "$landing"
grep -Fq 'https://dmf.vibraalto.cl/assets/images/jpg_0_19kb.jpg' "$landing"
grep -Fq 'id="dmf-signal"' "$landing"
grep -Fq 'id="dmf-signal-stage"' "$landing"
grep -Fq 'src="/assets/dmf-receiver.js?v=real-receiver-1"' "$landing"
grep -Fq 'src="/assets/dmf-manufacturing.js?v=manufacturing-master-1"' "$landing"
grep -Fq 'data-dmf-cta="signal-gateway"' "$landing"
grep -Fq 'id="dmf-manufacturing-proof"' "$landing"
grep -Fq 'data-dmf-print-cta="print-master"' "$landing"
grep -Fq 'utm_campaign=dmf_manufacturing_master' "$landing"
test "$(grep -c 'data-dmf-proof="' "$landing")" -eq 4
test "$(grep -c "dmf_manufacturing_title:'" "$landing")" -eq 3
grep -Fq 'https://dmf.vibraalto.cl/?utm_source=vibraalto&amp;utm_medium=dmf_signal_block&amp;utm_campaign=dmf_academy&amp;utm_content=receiver_3d#academy' "$landing"
grep -Fq 'class="dmf-relic-state"' "$landing"
grep -Fq 'class="dmf-relic-readout"' "$landing"
test -f public/assets/dmf-receiver.js
node --check public/assets/dmf-receiver.js
grep -Fq "new CustomEvent('dmf_signal_3d_state'" public/assets/dmf-receiver.js
grep -Fq "stage.dataset.renderMode='demian-receiver'" public/assets/dmf-receiver.js
grep -Fq "'/assets/dmf-studio-optimized-59ce574c.glb'" public/assets/dmf-receiver.js
grep -Fq 'material.onBeforeCompile=function(shader)' public/assets/dmf-receiver.js
grep -Fq "geometry.setAttribute('aZoneId'" public/assets/dmf-receiver.js
grep -Fq "quality=width<480?'static':width<768?'balanced':'high'" public/assets/dmf-receiver.js
grep -Fq "connection.saveData" public/assets/dmf-receiver.js
grep -Fq "new IntersectionObserver" public/assets/dmf-receiver.js
grep -Fq "transmitting:{es:'TRANSMISIÓN',en:'TRANSMITTING',zh:'传输中'}" public/assets/dmf-receiver.js
if grep -Fq '/assets/dmf-signal-chrome.glb' "$landing" public/assets/dmf-receiver.js; then
  echo 'Legacy DMF proxy model is still referenced by the landing' >&2
  exit 1
fi
test -f public/assets/dmf-studio-optimized-59ce574c.glb
test "$(stat -c '%s' public/assets/dmf-studio-optimized-59ce574c.glb)" -eq 7998604
test "$(sha256sum public/assets/dmf-studio-optimized-59ce574c.glb | cut -d ' ' -f 1)" = '59ce574c47cbf0a0e56e3ca736ddeadc9e31cb8849eda49fe8cefb9a83dc183b'
test -f public/assets/dmf-manufacturing.js
node --check public/assets/dmf-manufacturing.js
grep -Fq "event:'dmf_print_master_cta'" public/assets/dmf-manufacturing.js
grep -Fq "new CustomEvent('dmf_manufacturing_proof'" public/assets/dmf-manufacturing.js
grep -Fq "fetch('/assets/dmf-manufacturing-proof.json',{cache:'no-store'" public/assets/dmf-manufacturing.js
test -f public/assets/dmf-manufacturing-proof.json
EXPECTED_3MF_SHA='ca896af51d718b2586a93c29515d59f8f72d3b60d294e1359f19d1db33c1ae82' node - <<'NODE'
const fs=require('fs');
const gate=JSON.parse(fs.readFileSync('public/assets/dmf-manufacturing-proof.json','utf8'));
const valid=gate.pass===true&&gate.watertight===true&&
  gate.boundary===0&&gate.nonManifold===0&&gate.degenerate===0&&gate.components===1&&
  gate.sealedCavityCount===0&&gate.sealedAirVoxels===0&&
  gate.drainCount===2&&gate.drainReachableVolumePct===100&&
  gate.hollowReductionPct===71.2&&gate.fidelityP95MM===9.608&&
  gate.fidelityP95MM<=gate.fidelityThresholdP95MM&&
  gate.removedPct<=gate.removedThresholdPct&&
  gate.threemfBytes===10413306&&gate.threemfSHA256===process.env.EXPECTED_3MF_SHA;
if(!valid)throw new Error('Invalid DMF Manufacturing Master proof');
NODE
grep -Fq "event:'dmf_academy_cta'" "$landing"
grep -Fq 'window.dataLayer=window.dataLayer||[]' "$landing"
grep -Fq 'document.documentElement.dataset.dmfLastCta=detail.cta' "$landing"
grep -Fq "new CustomEvent('dmf_academy_cta'" "$landing"
test "$(grep -c 'data-dmf-cta=' "$landing")" -eq 3
test "$(grep -c '<span class="carousel-dot' "$landing")" -eq 5
test "$(grep -c 'class="dmf-stage-orbit' "$landing")" -eq 1
test "$(grep -oE '[0-9]{2} · (Idea|Mix|Sound|Bass|Flow|Mindset|Market|Release)' "$landing" | wc -l)" -eq 8
dmf_line="$(grep -n '<!-- SLIDE 2: DMF ACADEMY -->' "$landing" | cut -d: -f1)"
vbc_line="$(grep -n '<!-- SLIDE 3: PUERTA GIRATORIA -->' "$landing" | cut -d: -f1)"
manifesto_line="$(grep -n '<!-- MANIFESTO -->' "$landing" | cut -d: -f1)"
signal_line="$(grep -n '<!-- DMF SIGNAL GATEWAY -->' "$landing" | cut -d: -f1)"
test "$dmf_line" -lt "$vbc_line"
test "$manifesto_line" -lt "$signal_line"
if grep -Fq '<!-- DEMOS -->' "$landing"; then
  echo 'The free 3D demos section was removed from the landing' >&2
  exit 1
fi
grep -Fq '<section class="kaldi-strip" id="kaldi">' "$landing"

# Lighthouse and NERHIA observatory resilience.
grep -Fq '<meta name="viewport" content="width=device-width, initial-scale=1.0">' "$landing"
if grep -Fq 'maximum-scale=1' "$landing"; then
  echo 'Viewport must allow browser zoom' >&2
  exit 1
fi
grep -Fq 'label for="spd"' "$landing"
grep -Fq 'label for="tilt"' "$landing"
grep -Fq 'id="reactor-fallback"' "$landing"
grep -Fq "probeCanvas.getContext('webgl2')" "$landing"
grep -Fq "ROUTER+'/router/status'" "$landing"
grep -Fq "ROUTER+'/observatory/snapshot'" "$landing"
test "$(grep -c '<h3 data-i="p[1-4]_h">' "$landing")" -eq 4
if grep -Fq 'href="javascript:void(0)"' "$landing"   || grep -Fq 'nerhia-api-852702111467.us-central1.run.app/status' "$landing"   || grep -Fq 'https://vibraalto.cl/api/nerhia/constellation/overview' "$landing"; then
  echo 'Legacy non-crawlable or direct NERHIA endpoints remain' >&2
  exit 1
fi

# Hero lockup and small-size mandala favicon.
grep -Fq 'grid-template-columns: auto auto' "$landing"
grep -Fq 'grid-column: 1 / -1' "$landing"
grep -Fq 'text-indent: 0.11em' "$landing"
grep -Fq 'href="/favicon.svg?v=mandala-violeta-1"' "$landing"
grep -Fq '<circle cx="1125" cy="1125" r="1070" fill="url(#bg)"/>' public/favicon.svg
grep -Fq '<circle cx="1125" cy="1125" r="860" fill="#6d28d9"/>' public/favicon.svg
if grep -Fq '#00d4ff' public/favicon.svg; then
  echo 'The VibraAlto mandala has no cyan center circle' >&2
  exit 1
fi
for icon in icon-192 icon-512 apple-touch-icon; do test -s "public/icons/$icon.png"; done
grep -Fq '/icons/icon-512.png' public/manifest.json

# Constelación de Agentes: las 4 fichas del Hub con su escudo, conversando por el VBC.
grep -Fq 'id="agentes"' "$landing"
test "$(grep -c 'class="cst-card" data-agent=' "$landing")" -eq 4
for agent in vibraalto rhymez exoleon monday; do
  test -s "public/assets/agentes/$agent.webp"
done
grep -Fq "var VBC_AURA='https://compute.vibraalto.cl/aura/chat'" "$landing"
grep -Fq '/assets/agentes/titulo-agentes-galacticos.webp' "$landing"
test -s public/assets/agentes/titulo-agentes-galacticos.webp
grep -Fq 'id="cst-emblem"' "$landing"
grep -Fq 'id="cst-radar"' "$landing"
test "$(grep -o 'class="cst-contact" data-agent=' "$landing" | wc -l)" -eq 4
test "$(grep -o 'class="cst-ring r' "$landing" | wc -l)" -eq 3
test "$(grep -c 'class="cst-tela"' "$landing")" -eq 4
test "$(grep -c 'class="cst-gyro"' "$landing")" -eq 4
grep -Fq "family=Syne:wght@800" "$landing"

# Cuello Negro: aviso +18, ADVERTENCIA legal y caja de 24 con las variantes reales de Shopify.
grep -Fq '<section class="cn-strip" id="cuello-negro"' "$landing"
grep -Fq 'id="cn-window" data-state="gate"' "$landing"
grep -Fq 'id="cn-shop" inert' "$landing"
grep -Fq 'El consumo nocivo de alcohol daña tu salud.' "$landing"
test "$(grep -c 'data-age="' "$landing")" -eq 2
test "$(grep -c "cn_origin:'" "$landing")" -eq 3
grep -Fq 'data-target="cuello-negro"' "$landing"
grep -Fq 'CUELLO NEGRO EXPERIENCE' "$landing"
grep -Fq 'class="cn-head"' "$landing"
grep -Fq '.cn-strip *::after{transition:none!important}' "$landing"
for asset in logo nombre nombre-linea botella-ambar botella-stout lata-ambar lata-stout lata-ipa lata-lager; do test -s "public/assets/cuello-negro/$asset.webp"; done
test "$(grep -o "cn_gate_law:'" "$landing" | wc -l)" -eq 3
for event in cn_age_gate cn_box_select cn_shop_click; do grep -Fq "track('$event'" "$landing"; done
# El modo presentación no fija el alto de las secciones: recortaba contenido en móvil.
if sed -n '/^html.deck-mode .cta-section {/,/^}/p' "$landing" | grep -Eq 'overflow: *hidden|[^-]height: *100vh|max-height'; then
  echo 'Deck mode must not clip sections' >&2
  exit 1
fi
for variant in 68936927936808 68936927969576 68936928002344 68936922038568 68936922071336 68936922104104 68936922136872 68936922169640; do
  grep -Fq "'$variant'" "$landing"
done

node scripts/test-exoleon-ui.js
node scripts/test-exoleon-orbit.js

if grep -Fq "role:'system'" "$landing"; then
  echo 'A system prompt must not be exposed in the browser'
  exit 1
fi

echo 'Landing source preserves Closer A, attention field, LEDs, DMF Academy + real Demian Receiver + Manufacturing Master, Kaldi, lockup and favicon.'
