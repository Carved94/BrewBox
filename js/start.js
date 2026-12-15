import { angabe, alle, allesVergessen, beiAenderung, melden } from './speicher.js';
import { wartendeBilder } from './bilder.js';
import { anmelden, abgleichen } from './abgleich.js';
import { starte } from './rahmen.js';

const $ = (s) => document.querySelector(s);
async function zeige() {
  const da = !!await angabe('schluessel');
  $('#anmeldung').hidden = da;
  $('#drin').hidden = !da;
}
$('#anmeldung').addEventListener('submit', async (e) => {
  e.preventDefault();
  const knopf = $('#anmeldung button'), meldung = $('#meldung');
  knopf.disabled = true;
  meldung.textContent = 'Prüfe den Schlüssel …';
  try {
    await anmelden($('#schluessel').value.trim());
    $('#schluessel').value = '';
    meldung.textContent = '';
    await zeige();
    await abgleichen();
  } catch (f) { meldung.textContent = f.message; }
  knopf.disabled = false;
});
let sicher = false;
$('#abmelden').addEventListener('click', async (e) => {
  const warten = (await alle()).filter((x) => x.wartet).length + (await wartendeBilder()).length;
  if (!sicher) {
    sicher = true;
    e.target.textContent = warten ? `${warten} nicht abgeglichene Änderungen gehen verloren. Trotzdem abmelden?` : 'Wirklich abmelden?';
    setTimeout(() => { sicher = false; e.target.textContent = 'Dieses Gerät abmelden'; }, 5000);
    return;
  }
  await allesVergessen();
  melden({ art: 'anmeldung' });
  location.reload();
});
beiAenderung((w) => w.art === 'anmeldung' && zeige());
await zeige();
await starte({ anmeldungNoetig: false });
