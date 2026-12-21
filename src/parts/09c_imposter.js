
/* =============================================================================
   IMPOSTER — pass-and-play word game. Everyone gets the same secret word except
   the imposter(s), who get a similar but different word. Describe, vote, reveal.
   ============================================================================= */
const IMPOSTER_WORDS = {
  'Indian food': [['Samosa', 'Kachori'], ['Biryani', 'Pulao'], ['Dosa', 'Uttapam'], ['Gulab Jamun', 'Rasgulla'], ['Pav Bhaji', 'Vada Pav'], ['Jalebi', 'Imarti'], ['Paneer Tikka', 'Chicken Tikka'], ['Chole Bhature', 'Puri Sabzi'], ['Idli', 'Dhokla'], ['Lassi', 'Chaas'], ['Momos', 'Dumplings'], ['Pani Puri', 'Bhel Puri'], ['Kulfi', 'Ice cream'], ['Masala Chai', 'Filter Coffee'], ['Butter Chicken', 'Kadhai Chicken']],
  'Places in India': [['Goa', 'Kerala'], ['Taj Mahal', 'Red Fort'], ['Manali', 'Shimla'], ['Jaipur', 'Udaipur'], ['Mumbai', 'Delhi'], ['Rishikesh', 'Haridwar'], ['Ladakh', 'Spiti'], ['Darjeeling', 'Gangtok'], ['Varanasi', 'Prayagraj'], ['Ooty', 'Kodaikanal'], ['Andaman', 'Lakshadweep'], ['Hampi', 'Khajuraho'], ['Gateway of India', 'India Gate'], ['Marine Drive', 'Juhu Beach'], ['Golden Temple', 'Akshardham']],
  'Travel': [['Train', 'Bus'], ['Flight', 'Helicopter'], ['Hotel', 'Homestay'], ['Backpack', 'Suitcase'], ['Passport', 'Aadhaar card'], ['Beach', 'Lake'], ['Mountain', 'Hill'], ['Tent', 'Hut'], ['Auto-rickshaw', 'Taxi'], ['Map', 'Compass'], ['Sunscreen', 'Moisturiser'], ['Camera', 'Binoculars'], ['Boat', 'Ship'], ['Fort', 'Palace'], ['Waterfall', 'River']],
  'Bollywood': [['Sholay', 'Deewar'], ['DDLJ', 'Kuch Kuch Hota Hai'], ['3 Idiots', 'PK'], ['Dangal', 'Sultan'], ['Lagaan', 'Chak De India'], ['Zindagi Na Milegi Dobara', 'Dil Chahta Hai'], ['Shah Rukh Khan', 'Salman Khan'], ['Deepika Padukone', 'Alia Bhatt'], ['Amitabh Bachchan', 'Rajinikanth'], ['Queen', 'Piku'], ['Yeh Jawaani Hai Deewani', 'Wake Up Sid'], ['Kabir Singh', 'Animal']],
  'Cricket & sports': [['Virat Kohli', 'Rohit Sharma'], ['Sachin Tendulkar', 'MS Dhoni'], ['Cricket', 'Baseball'], ['Football', 'Hockey'], ['Kabaddi', 'Kho-kho'], ['Badminton', 'Tennis'], ['Sixer', 'Boundary'], ['IPL', 'World Cup'], ['Chess', 'Carrom'], ['Ludo', 'Snakes and Ladders']],
  'Everyday things': [['Umbrella', 'Raincoat'], ['Pillow', 'Blanket'], ['Phone', 'Tablet'], ['Mirror', 'Window'], ['Pen', 'Pencil'], ['Fan', 'AC'], ['Toothbrush', 'Comb'], ['Watch', 'Bracelet'], ['Spoon', 'Fork'], ['Shoes', 'Sandals'], ['Book', 'Newspaper'], ['Chair', 'Sofa']],
  'Animals & nature': [['Tiger', 'Lion'], ['Elephant', 'Rhino'], ['Peacock', 'Parrot'], ['Monkey', 'Langur'], ['Cow', 'Buffalo'], ['Camel', 'Horse'], ['Dolphin', 'Shark'], ['Snake', 'Lizard'], ['Mango', 'Papaya'], ['Rose', 'Lotus'], ['Rain', 'Snow'], ['Sunrise', 'Sunset']],
  'Festivals': [['Diwali', 'Holi'], ['Eid', 'Christmas'], ['Ganesh Chaturthi', 'Durga Puja'], ['Navratri', 'Garba night'], ['Raksha Bandhan', 'Bhai Dooj'], ['Pongal', 'Makar Sankranti'], ['Onam', 'Bihu'], ['Wedding', 'Birthday party'], ['Baraat', 'Sangeet'], ['Lohri', 'Baisakhi']]
};

Games.LIST.push({ id: 'imposter', name: 'Imposter', emoji: '🕵️', desc: 'Everyone gets the same word except the imposter. Find them!', min: 3 });

GAME_IMPL.imposter = function (api) {
  const P = api.players, N = P.length;
  let cat = 'Any', imps = N >= 7 ? 2 : 1, round = 0;
  const intro = () => {
    api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="big-letter" style="font-size:3rem">🕵️</div>
      <p class="hint" style="color:rgba(241,230,204,.8)">Pass the phone. Each player secretly sees their word. Everyone has the <b style="color:var(--gold)">same word</b> except the imposter, who gets a <b style="color:var(--gold)">similar but different</b> one. Nobody knows who the imposter is, not even the imposter!</p>
      <h3 style="color:var(--cream);margin:12px 0 6px;font-size:1rem">Category</h3>
      <div class="share-chips" id="ipCat" style="justify-content:center">${['Any'].concat(Object.keys(IMPOSTER_WORDS)).map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-c="${c}">${c}</button>`).join('')}</div>
      <h3 style="color:var(--cream);margin:12px 0 6px;font-size:1rem">Imposters</h3>
      <div class="share-chips" id="ipImp" style="justify-content:center">${[1, 2].map(n => `<button class="chip ${n === imps ? 'on' : ''}" data-n="${n}" ${n === 2 && N < 5 ? 'disabled' : ''}>${n}</button>`).join('')}</div>
      <button class="btn gold xl" id="ipGo" style="margin-top:14px">Deal the words</button></div>`;
    $('#ipCat').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { cat = b.dataset.c; intro(); } };
    $('#ipImp').onclick = e => { const b = e.target.closest('[data-n]'); if (b && !b.disabled) { imps = +b.dataset.n; intro(); } };
    $('#ipGo').onclick = deal;
  };
  const deal = () => {
    round++;
    const c = cat === 'Any' ? Util.pick(Object.keys(IMPOSTER_WORDS)) : cat;
    const pair = Deck.draw('imp-' + c, IMPOSTER_WORDS[c]), flip = Math.random() < .5;
    const crewW = flip ? pair[1] : pair[0], impW = flip ? pair[0] : pair[1];
    const who = Util.shuffle(P.map((_, i) => i)).slice(0, imps);
    const order = Util.shuffle(P.map((_, i) => i));
    let k = 0;
    const pass = () => {
      if (k >= N) return talk();
      const i = order[k]; api.turn(i);
      api.area.innerHTML = `<div class="g-panel ip-card" style="text-align:center"><p class="hint" style="color:rgba(241,230,204,.7)">Player ${k + 1} of ${N} · ${Util.esc(c)}</p>
        <div class="big-letter" style="font-size:2.6rem">📱</div><h3 style="color:var(--cream)">Pass the phone to<br/><b style="color:var(--gold);font-size:1.5rem">${Util.esc(P[i])}</b></h3>
        <p class="hint" style="color:rgba(241,230,204,.7)">Only ${Util.esc(P[i])} should look.</p><button class="btn gold xl" id="ipShow">Show my word</button></div>`;
      $('#ipShow').onclick = () => {
        api.area.innerHTML = `<div class="g-panel ip-card" style="text-align:center"><p class="hint" style="color:rgba(241,230,204,.7)">${Util.esc(P[i])}, your word is</p>
          <div class="ip-word">${Util.esc(who.includes(i) ? impW : crewW)}</div><p class="hint" style="color:rgba(241,230,204,.7)">Remember it. Don't say it out loud!</p>
          <button class="btn gold xl" id="ipHide">Got it, hide it</button></div>`;
        $('#ipHide').onclick = () => { k++; pass(); };
      };
    };
    const talk = () => {
      const first = order[Math.floor(Math.random() * N)];
      api.turn(first);
      let left = 90 * 1;
      api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="big-letter" style="font-size:2.6rem">🗣️</div>
        <h3 style="color:var(--cream)">Describe your word</h3>
        <p class="hint" style="color:rgba(241,230,204,.8)">Going around from <b style="color:var(--gold)">${Util.esc(P[first])}</b>, each player says <b>one word or short clue</b> about their word. Don't make it too obvious, or the imposter will catch on! Do 2 rounds, then vote.</p>
        <div class="ip-timer" id="ipT">1:30</div><button class="btn gold xl" id="ipVote">Time to vote</button></div>`;
      const iv = api.interval(() => { left--; const el = $('#ipT'); if (!el) return clearInterval(iv); el.textContent = Math.floor(Math.max(0, left) / 60) + ':' + String(Math.max(0, left) % 60).padStart(2, '0'); if (left <= 0) { clearInterval(iv); el.textContent = "Time's up!"; if (navigator.vibrate) navigator.vibrate(200); } }, 1000);
      $('#ipVote').onclick = () => { clearInterval(iv); vote(); };
    };
    const vote = () => {
      const picked = new Set();
      const draw = () => {
        api.area.innerHTML = `<div class="g-panel" style="text-align:center"><h3 style="color:var(--cream)">Who is the imposter?</h3>
          <p class="hint" style="color:rgba(241,230,204,.8)">Talk it over, then tap the ${imps === 1 ? 'player' : `${imps} players`} the group votes out.</p>
          <div class="ip-vote">${P.map((p, i) => `<button class="${picked.has(i) ? 'on' : ''}" data-v="${i}">${Util.avatar ? Util.avatar(p, 'sm') : ''}<span>${Util.esc(p)}</span></button>`).join('')}</div>
          <button class="btn gold xl" id="ipReveal" ${picked.size === imps ? '' : 'disabled'}>Reveal</button></div>`;
        $$('[data-v]').forEach(b => b.onclick = () => { const i = +b.dataset.v; if (picked.has(i)) picked.delete(i); else if (picked.size < imps) picked.add(i); draw(); });
        $('#ipReveal').onclick = () => reveal([...picked]);
      };
      draw();
    };
    const reveal = votes => {
      const caught = who.filter(i => votes.includes(i)), escaped = who.filter(i => !votes.includes(i));
      const crewWin = escaped.length === 0;
      P.forEach((_, i) => { if (who.includes(i)) { if (!votes.includes(i)) api.add(i, 30); } else if (crewWin) api.add(i, 10); });
      api.area.innerHTML = `<div class="g-panel" style="text-align:center"><div class="big-letter" style="font-size:3rem">${crewWin ? '🎉' : '😈'}</div>
        <h3 style="color:var(--cream)">${crewWin ? 'Imposter caught!' : escaped.length === imps ? 'The imposter got away!' : 'One imposter got away!'}</h3>
        <p style="color:var(--cream)">${who.length > 1 ? 'Imposters' : 'Imposter'}: <b style="color:var(--gold)">${who.map(i => Util.esc(P[i])).join(' & ')}</b></p>
        <div class="ip-words"><div><small>Everyone's word</small><b>${Util.esc(crewW)}</b></div><div><small>Imposter's word</small><b>${Util.esc(impW)}</b></div></div>
        <p class="hint" style="color:rgba(241,230,204,.75)">${crewWin ? 'Crew +10 each.' : 'Imposter +30 for staying hidden.'}</p>
        <div class="row" style="justify-content:center;gap:8px"><button class="btn gold" id="ipNext">Next round</button><button class="btn ghost-light" id="ipSet">Change category</button></div></div>`;
      $('#ipNext').onclick = deal; $('#ipSet').onclick = intro;
    };
    pass();
  };
  intro();
};
