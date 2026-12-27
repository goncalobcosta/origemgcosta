for (const n of D.novidades.slice(0, 4)) $('novidades').append(el('li', n));
// Os áudios estão cifrados: sem a palavra-passe certa não se conseguem abrir.
$('passe').onsubmit = async e => {
  e.preventDefault(); const botao = $('passe').querySelector('button'); botao.disabled = true; $('aviso').textContent = 'A abrir…';
  try {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode($('palavra').value.trim()), 'PBKDF2', false, ['deriveKey']), sons = [];
    for (let k = 1; k <= 1; k++) {
      const r = await fetch('audio-' + k + '.bin'); if (!r.ok) throw Error('rede'); const b = new Uint8Array(await r.arrayBuffer());
      const chave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b.slice(0, 16), iterations: 1000000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      const som = el('audio'); som.controls = true; som.src = URL.createObjectURL(new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28) }, chave, b.slice(28))], { type: 'audio/mp4' })); sons.push(som);
    }
    $('audios').replaceChildren(...sons); $('passe').hidden = true;
  } catch (erro) { $('aviso').textContent = erro.name === 'OperationError' ? 'A palavra-passe não está certa.' : 'Não deu para carregar o áudio. Verifique a ligação e tente outra vez.'; }
  botao.disabled = false;
};
