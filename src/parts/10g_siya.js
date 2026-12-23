
/* =============================================================================
   ENVI — Envelora's travel assistant.
   Runs on the phone: understands common travel questions (English + a little
   Hinglish), answers from the app's guides, your trips, live weather, maps and
   Wikipedia, and can open the right screen for you. She "learns" by remembering
   your name, favourite places and travel style — kept only on this phone.
   ============================================================================= */
const Siya = {
  KEY: 'envelora.v1.siya',
  mem() { const m = Store.get(this.KEY, null) || {}; return Object.assign({ name: '', likes: {}, moods: {}, notes: [], msgs: [], last: '', voice: false }, m); },
  save(m) { m.msgs = m.msgs.slice(-60); Store.set(this.KEY, m); },
  acts: {}, aid: 0,
  act(fn) { const id = 'sa' + (++this.aid); this.acts[id] = fn; return id; },

  /* ---------- understanding ---------- */
  norm(s) { return ' ' + String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9₹\s-]/g, ' ').replace(/\s+/g, ' ').trim() + ' '; },
  /** the place a message talks about: a known place name, "in/to/at X", or "there" = the last place */
  place(raw, m) {
    const q = this.norm(raw);
    let best = null;
    PLACES.forEach(p => {
      if (p.meta === 'State' && best) return;
      const n = ' ' + p.v.toLowerCase() + ' ';
      if (q.includes(n) && (!best || p.v.length > best.length)) best = p.v;
    });
    if (!best) { const mm = String(raw).match(/\b(?:in|to|at|of|for|near|visit|about)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/); if (mm && !/^(I|My|Me|The|A)$/.test(mm[1])) best = mm[1]; }
    if (!best && /\b(there|here|wahan|waha|yahan)\b/.test(q)) best = m.last || this.tripDest();
    return best;
  },
  num(q, re) { const x = q.match(re); return x ? +x[1] : 0; },
  trip() { try { return (Trips.listOwn() || []).find(t => t.days && t.days.length && t.end >= Util.ymd(new Date())) || Trips.loadOwn(); } catch (e) { return null; } },
  tripDest() { const t = this.trip(); return t ? t.destination : ''; },
  is(q, words) { return words.some(w => q.includes(' ' + w + ' ') || q.includes(' ' + w)); },

  /* ---------- the brain: one message in, one reply out ---------- */
  async reply(raw) {
    const m = this.mem(), q = this.norm(raw), esc = Util.esc;
    let place = this.place(raw, m);
    const learnPlace = p => { if (!p) return; m.likes[p] = (m.likes[p] || 0) + 1; m.last = p; };
    const R = (html, chips = []) => ({ html, chips });

    // learn about the traveller
    let mm = raw.match(/\b(?:my name is|i am|im|call me|mera naam)\s+([A-Za-z][A-Za-z ]{1,24})/i);
    if (mm && !/\b(going|travelling|traveling|planning|in|at|from|fine|good|ok)\b/i.test(mm[1])) { m.name = mm[1].trim().split(' ').map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' '); this.save(m); return R(`Nice to meet you, <b>${esc(m.name)}</b>! I'll remember that. Where are you thinking of going next?`, ['Suggest a weekend trip', 'Best places in winter']); }
    const moodWords = { mountains: /mountain|hill|snow|trek|pahad/, beaches: /beach|sea|ocean|island/, heritage: /heritage|fort|palace|history|historic/, spiritual: /spiritual|temple|pilgrim|mandir|peace/, nature: /nature|forest|wildlife|waterfall|jungle/, food: /food|eat|cafe|street food/ };
    if (/\b(i like|i love|i prefer|mujhe .* pasand)\b/.test(q)) {
      const got = Object.keys(moodWords).filter(k => moodWords[k].test(q)); got.forEach(k => m.moods[k] = (m.moods[k] || 0) + 2);
      if (place) learnPlace(place); this.save(m);
      if (got.length || place) return R(`Got it, you like ${esc([...got, place].filter(Boolean).join(' and '))}. I'll keep that in mind for suggestions.`, ['Suggest a trip for me']);
    }
    if (/\bremember (that )?/.test(q)) { const note = raw.replace(/.*?remember (that )?/i, '').trim().slice(0, 120); if (note) { m.notes.push(note); this.save(m); return R(`Okay, I'll remember: “${esc(note)}”.`); } }
    if (/(what do you know about me|what you know about me|my profile|meri jankari)/.test(q)) {
      const likes = Object.entries(m.likes).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]), moods = Object.entries(m.moods).sort((a, b) => b[1] - a[1]).map(x => x[0]);
      return R(`Here's what I remember (only on this phone):<ul>${m.name ? `<li>Your name: <b>${esc(m.name)}</b></li>` : ''}${likes.length ? `<li>Places you ask about: ${esc(likes.join(', '))}</li>` : ''}${moods.length ? `<li>You like: ${esc(moods.join(', '))}</li>` : ''}${m.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>${!m.name && !likes.length && !moods.length && !m.notes.length ? 'Nothing yet. Tell me what you like!' : ''}`, ['Forget everything']);
    }
    if (/\b(forget everything|forget me|clear memory|delete my data)\b/.test(q)) { Store.del ? Store.del(this.KEY) : Store.set(this.KEY, null); return R('Done. I have forgotten everything about you on this phone.'); }

    // small talk (typos and stretched words like "hyy", "heyyy", "hiii" count too)
    const sq = q.replace(/([a-z])\1+/g, '$1');                     // "heyyy" → "hey", "hiii" → "hi"
    const GREET = /^ (hi|hy|hey|hai|hay|helo|hlo|hel|halo|hola|yo|sup|wasup|whats up|namaste|namaskar|namaskaram|vanakam|sat sri akal|ram ram|jai shri ram|jai hind|salam|asalam alaikum|god (morning|afternoon|evening|night)|gm|gn|morning|evening|siya|hi siya|hey siya|helo siya)( siya| there| dear| ji| yar| bro)? $/;
    if (GREET.test(sq)) {
      if (/ (god night|gn) $/.test(sq)) return R(`Good night${m.name ? ', ' + esc(m.name.split(' ')[0]) : ''}! Sleep well, and dream of your next trip.`);
      return R(`${this.hello(m)} ${m.msgs.length > 4 ? 'Good to see you again.' : "I'm ENVI, your travel buddy."} What can I help you with?`, this.suggest(m));
    }
    // "hi, weather in goa" → answer the question part
    const lead = sq.match(/^ (hi|hy|hey|hai|helo|hlo|namaste|siya|hey siya|hi siya)\b/);
    if (lead && q.trim().split(' ').length > 2) return this.reply(raw.replace(/^\s*(hi+|hy+|he+y+|hai|hel+o+|hlo+|namaste|siya)[\s,!.]*(siya[\s,!.]*)?/i, '') || raw);
    if (/^ (ok|okay|k|kk|fine|cool|nice|great|good|wow|awesome|super|hmm|hm|accha|acha|thik hai|theek hai|alright|sure|yes|ya|yeah|haan|ha) $/.test(sq)) return R(['Great!', 'Alright!', 'Sounds good!'][Math.floor(Math.random() * 3)] + ' Anything else I can help with?', this.suggest(m));
    if (/^ (no|nope|nahi|na|nothing|no thanks) $/.test(sq)) return R('Okay! I am right here whenever you need me.');
    if (/\b(who (made|created|built) you|your (creator|maker)|kisne banaya)\b/.test(q)) return R('I was made by the <b>Envelora</b> team to help Indian travellers plan better trips.');
    if (/\b(are you (a )?(robot|bot|human|ai|real)|tum kaun ho|aap kaun ho|who r u)\b/.test(q)) return R("I'm ENVI, Envelora's travel assistant. I'm not a human, but I know a lot about travelling in India!", this.suggest(m));
    if (/\b(joke|make me laugh|funny)\b/.test(q)) return R(['Why did the traveller bring a ladder to the hill station? To reach new heights!', 'My favourite exercise? Running late for a train.', 'I told my suitcase there will be no vacation this year. Now I am dealing with emotional baggage.'][Math.floor(Math.random() * 3)]);
    if (/\b(sorry|my bad|maaf)\b/.test(q)) return R('No problem at all! How can I help?');
    if (/\b(love you|you are (great|good|awesome|best|smart)|good job|well done)\b/.test(q)) return R('Aww, thank you! You are a great traveller yourself.');
    if (/\b(bored|boring)\b/.test(q)) return R('Bored? Let me suggest a quick getaway!', ['Suggest a weekend trip', 'Surprise me']);
    if (/\b(who are you|your name|what can you do|help|kya kar sakti)\b/.test(q)) return R(`I'm <b>ENVI</b>, your Envelora travel buddy. I can:<ul><li>Suggest places, food and shopping for any place in India</li><li>Tell the weather, best season and a rough budget</li><li>Find the distance between two places</li><li>Show today's plan, next activity, driver, packing and expenses of your trip</li><li>Open the planner, route map, open trips or sealed trips</li></ul>Ask me in simple words, English or Hinglish.`, this.suggest(m));
    if (/\b(thank|thanks|thx|dhanyavad|shukriya)\b/.test(q)) return R(`Happy to help${m.name ? ', ' + esc(m.name.split(' ')[0]) : ''}! Have a lovely trip.`);
    if (/^ (bye|goodbye|see you|tata) /.test(q)) return R('Bye! Tap me anytime you need travel help.');
    if (/\b(how are you|how r u|how ru|kaise ho|kaisi ho|kya hal|kya haal|whats up|wassup)\b/.test(q)) return R("I'm great and ready to travel! Where shall we go?", this.suggest(m));

    // safety
    if (/\b(emergency|police|ambulance|helpline|sos|madad|help number)\b/.test(q)) return R(`Save these numbers (work all over India):<ul><li><b>112</b> All emergencies</li><li><b>100</b> Police · <b>108</b> Ambulance · <b>101</b> Fire</li><li><b>1091</b> Women helpline · <b>1363</b> Tourist helpline</li></ul>Share your live location with your clan from the clan chat.`);

    // your trip
    const t = this.trip();
    if (/\b(today|todays|aaj|next activity|whats next|what is next|my plan|schedule|itinerary)\b/.test(q) && !/\bweather|mausam\b/.test(q)) {
      if (!t) return R("You don't have a trip yet. Shall we plan one?", ['Plan a trip']);
      const info = Chat.todayInfo(t), nx = info.next;
      if (/\bnext\b/.test(q) && nx) return R(`Next up: <b>${esc(nx.title)}</b>${nx.time ? ' at ' + Util.fmtSpan(nx) : ''}${nx.place ? ' · ' + esc(nx.place) : ''}${nx.driver ? `<br>Driver: ${esc(nx.driver)}${nx.driverPhone ? ` · <a href="tel:${esc(nx.driverPhone)}">${esc(nx.driverPhone)}</a>` : ''}` : ''}`);
      return R(`<b>${esc(t.destination)}</b> · ${esc(info.label)}<ul>${info.items.length ? info.items.map(a => `<li>${a.time ? '<b>' + Util.fmtSpan(a) + '</b> · ' : ''}${esc(a.title)}</li>`).join('') : '<li>No plans for this day yet.</li>'}</ul>`, [{ label: 'Open my trip', act: this.act(() => this.go(() => Planner.open({ tripId: t.id }))) }]);
    }
    if (/\b(driver|cab|gaadi|gadi|vehicle)\b/.test(q) && t) {
      const c = t.cab; return R(c && (c.driver || c.vehicleNo) ? `Trip driver: <b>${esc(c.driver || '—')}</b>${c.driverPhone ? ` · <a href="tel:${esc(c.driverPhone)}">${esc(c.driverPhone)}</a>` : ''}<br>${esc([c.vehicleColor, c.vehicleName, c.vehicleType].filter(Boolean).join(' '))}${c.vehicleNo ? ' · ' + esc(c.vehicleNo) : ''}` : 'No trip driver is saved yet. Set one at the top of your Day Plan.', [{ label: 'Open Day Plan', act: this.act(() => this.go(() => Planner.open({ tripId: t.id, tab: 1 }))) }]);
    }
    if (/\b(pack|packing|luggage|bag|kya le ?jaye)\b/.test(q)) {
      const g = guideFor(place || (t && t.destination) || '');
      if (t && !place) { const left = (t.packing || []).filter(p => !p.packed); return R(`Packing for <b>${esc(t.destination)}</b>: ${(t.packing || []).length - left.length} of ${(t.packing || []).length} packed.${left.length ? `<br>Still to pack: ${esc(left.slice(0, 8).map(p => p.text).join(', '))}${left.length > 8 ? '…' : ''}` : ' All packed!'}`, [{ label: 'Open packing list', act: this.act(() => this.go(() => Planner.open({ tripId: t.id, tab: 2 }))) }]); }
      return R(`For ${esc(place || 'any trip')}, carry:<ul>${[...(g ? g.packing : []), 'ID card + tickets', 'Phone charger & power bank', 'Basic medicines', 'Comfortable shoes'].slice(0, 7).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`);
    }
    if (/\b(spent|expense|expenses|kharcha|kharch|how much .* spend)\b/.test(q) && t) {
      const ex = t.expenses || [], sum = ex.reduce((a, e) => a + (+e.amount || 0), 0), ppl = (t.travellers || []).length || 1;
      return R(ex.length ? `On <b>${esc(t.destination)}</b> you've spent <b>${Util.inr(sum)}</b> in ${ex.length} expense${ex.length > 1 ? 's' : ''}, about <b>${Util.inr(Math.round(sum / ppl))}</b> per person.` : 'No expenses added yet for your trip.', [{ label: 'Open expenses', act: this.act(() => this.go(() => Planner.open({ tripId: t.id, tab: 3 }))) }]);
    }

    // distance between two places
    mm = raw.match(/(?:from\s+)?([A-Za-z][A-Za-z ]{1,30}?)\s+(?:to|se)\s+([A-Za-z][A-Za-z ]{1,30}?)(?:\s+(?:kitna door|distance|how far|by road|tak))?\s*\??$/i);
    if ((/\b(distance|how far|kitna door|km|kilometer|how long .* drive|travel time)\b/.test(q)) && mm) {
      const a = mm[1].replace(/^(distance|how far is it|how far|what is the distance)( between| from)?\s*/i, '').trim(), b = mm[2].trim();
      const [pa, pb] = [await RouteMap.geocode(a, ''), await RouteMap.geocode(b, '')];
      if (!pa || !pb) return R(`I couldn't find ${esc(!pa ? a : b)} on the map. Try the full name of the town.`);
      const rd = await RouteMap.road([pa, pb]); learnPlace(b); this.save(m);
      const air = Math.round(Nearby.dist(pa[0], pa[1], pb[0], pb[1]));
      return R(rd ? `<b>${esc(a)} → ${esc(b)}</b>: about <b>${Math.round(rd.km)} km</b> by road, around <b>${rd.min >= 60 ? Math.floor(rd.min / 60) + ' h ' + Math.round(rd.min % 60) + ' min' : Math.round(rd.min) + ' min'}</b> driving.` : `<b>${esc(a)} → ${esc(b)}</b>: about <b>${air} km</b> in a straight line (road distance is usually 20–40% more).`,
        [{ label: 'Plan this trip', act: this.act(() => this.go(() => Planner.open({ fresh: true, dest: b }))) }]);
    }

    // weather
    if (/\b(weather|temperature|mausam|rain|baarish|cold|hot|garmi|thand)\b/.test(q) && !/\b(best time|season|when to)\b/.test(q)) {
      const p = place || (t && t.destination);
      if (!p) { const w = Now.wx; return R(w ? `Right now near you (${esc(w.place)}): <b>${Math.round(w.temp)}°C</b>, ${esc((Now.CODES[w.code] || ['', 'Weather'])[1])}. High ${Math.round(w.hi)}° / Low ${Math.round(w.lo)}°.` : 'Tell me a place, like “weather in Shimla”.'); }
      try {
        const [la, lo] = await Nearby.locate(p);
        const j = await Nearby.getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`, {}, 9000);
        learnPlace(p); this.save(m);
        const d = j.daily, days = [0, 1, 2].map(i => `<li>${i === 0 ? 'Today' : Util.fmtDate(d.time[i], { weekday: 'short', day: 'numeric', month: 'short' })}: ${Math.round(d.temperature_2m_max[i])}° / ${Math.round(d.temperature_2m_min[i])}°${d.precipitation_probability_max[i] >= 40 ? ` · ${d.precipitation_probability_max[i]}% rain` : ''}</li>`).join('');
        return R(`Weather in <b>${esc(p)}</b> now: <b>${Math.round(j.current.temperature_2m)}°C</b>, ${esc((Now.CODES[j.current.weather_code] || ['', 'Weather'])[1])}.<ul>${days}</ul>`, [`Best time to visit ${p}`, `What to pack for ${p}`]);
      } catch (e) { return R(`I couldn't get the weather for ${esc(p)} right now. Check your internet and ask again.`); }
    }

    // best season
    if (/\b(best time|season|when (should|to) (i )?(go|visit)|kab jaye|kab jana)\b/.test(q)) {
      const p = place || (t && t.destination); if (!p) return R('Which place? For example: “best time to visit Manali”.');
      learnPlace(p); this.save(m); return R(this.seasonFor(p), [`Places to visit in ${p}`, `Weather in ${p}`]);
    }

    // budget
    if (/\b(budget|cost|how much (money|will it cost|does it cost)|price|kitna (paisa|kharcha|lagega)|expensive|cheap)\b/.test(q)) {
      const p = place || (t && t.destination) || 'your trip', days = this.num(q, /(\d+)\s*(day|days|din|night|nights|raat)/) || (t ? t.days.length : 3), ppl = this.num(q, /(\d+)\s*(people|persons|person|friends|log|members|travellers|travelers|pax|of us)/) || (t ? (t.travellers || []).length : 2);
      const tier = /goa|leh|ladakh|andaman|havelock|udaipur|shimla|gangtok/i.test(p) ? 1.35 : /varanasi|rishikesh|hampi|pushkar|amritsar|gokarna/i.test(p) ? .8 : 1;
      const lo = Math.round(1500 * tier / 100) * 100, md = Math.round(3000 * tier / 100) * 100, hi = Math.round(6500 * tier / 100) * 100;
      if (place) { learnPlace(place); this.save(m); }
      return R(`Rough budget for <b>${esc(p)}</b>, ${days} day${days > 1 ? 's' : ''}, ${ppl} ${ppl > 1 ? 'people' : 'person'} (stay + food + local travel, without train/flight tickets):<ul><li>Budget: <b>${Util.inr(lo * days * ppl)}</b> (${Util.inr(lo)}/person/day)</li><li>Comfort: <b>${Util.inr(md * days * ppl)}</b> (${Util.inr(md)}/person/day)</li><li>Premium: <b>${Util.inr(hi * days * ppl)}</b> (${Util.inr(hi)}/person/day)</li></ul>Prices go up in holidays and peak season. Track real spends in Expenses.`);
    }

    // plan / suggest a trip
    if (/\b(plan|create|make|banao)\b.*\b(trip|tour|journey|plan)\b|\bplan a trip\b|\bnew trip\b/.test(q)) {
      return R(place ? `Let's plan <b>${esc(place)}</b>! I'll open the planner with it filled in.` : 'Sure! Where do you want to go?', place ? [{ label: `Plan ${place}`, act: this.act(() => this.go(() => Planner.open({ fresh: true, dest: place }))) }] : ['Suggest a weekend trip', 'Plan a trip to Goa', 'Plan a trip to Manali']);
    }
    if (/\b(suggest|recommend|where should|where to go|kaha (ghume|jaye|jana)|weekend trip|trip idea|surprise)\b/.test(q)) {
      const mo = new Date().getMonth(), fav = Object.entries(m.moods).sort((a, b) => b[1] - a[1])[0];
      const want = /mountain|hill|snow/.test(q) ? 'mountains' : /beach|sea/.test(q) ? 'beaches' : /heritage|history|fort/.test(q) ? 'heritage' : /spiritual|temple/.test(q) ? 'spiritual' : fav ? fav[0] : '';
      const S = { mountains: mo >= 3 && mo <= 5 ? ['Manali', 'Shimla', 'Darjeeling'] : ['Rishikesh', 'Mussoorie', 'Munnar'], beaches: mo >= 5 && mo <= 8 ? ['Varkala', 'Pondicherry'] : ['Goa', 'Gokarna', 'Pondicherry'], heritage: ['Jaipur', 'Udaipur', 'Hampi'], spiritual: ['Varanasi', 'Rishikesh', 'Amritsar'], nature: ['Coorg', 'Shillong', 'Alleppey'], food: ['Amritsar', 'Lucknow', 'Kolkata'] };
      const pick = want && S[want] ? S[want] : (mo >= 9 || mo <= 1 ? ['Goa', 'Jaipur', 'Udaipur'] : mo >= 2 && mo <= 5 ? ['Manali', 'Darjeeling', 'Munnar'] : ['Coorg', 'Udaipur', 'Lonavala']);
      if (/surprise/.test(q)) return R('Want a surprise? Try a <b>Sealed trip</b>: pick a mood and budget, and the place stays sealed until the day you choose.', [{ label: 'Open Sealed trip', act: this.act(() => this.go(() => HomeMode.set('sealed'))) }]);
      return R(`${want ? `Since you like <b>${esc(want)}</b>, ` : ''}here are good picks for ${new Date().toLocaleDateString('en-IN', { month: 'long' })}:<ul>${pick.map(p => { const g = guideFor(p); return `<li><b>${esc(p)}</b>${g && !g.auto && g.tagline ? ' · ' + esc(g.tagline) : g && g.auto ? ' · ' + esc(g.mapState) : ''}</li>`; }).join('')}</ul>`, pick.map(p => ({ label: `Plan ${p}`, act: this.act(() => this.go(() => Planner.open({ fresh: true, dest: p }))) })));
    }
    if (/\b(open trip|group trip|package|agency|join a group)\b/.test(q)) return R('Open trips are ready-made group trips by travel agencies: fixed price, a trip captain and new friends.', [{ label: 'Browse open trips', act: this.act(() => this.go(() => { HomeMode.set('open'); setTimeout(() => OpenTrips.browse(), 400); })) }]);
    if (/\b(route|map|directions|rasta)\b/.test(q) && t) return R(`Your route for <b>${esc(t.destination)}</b> is in your clan's Route chip, and you can add stops on the way in the trip details.`, [{ label: 'Edit trip route', act: this.act(() => this.go(() => { Planner.open({ tripId: t.id }); setTimeout(() => { Planner.editingSetup = true; Planner.render(); }, 300); })) }]);

    // place guide: sights, food, shopping, stay
    const want = /\b(eat|food|khana|dish|cuisine|restaurant|famous food|street food)\b/.test(q) ? 'food'
      : /\b(shop|shopping|buy|market|kharid|souvenir)\b/.test(q) ? 'shopping'
      : /\b(activity|activities|things to do|kya kare|adventure)\b/.test(q) ? 'activities'
      : /\b(visit|see|places|sightseeing|attraction|ghum|ghoom|tourist|famous|spots|explore|dekhne)\b/.test(q) ? 'sights' : '';
    if (want) {
      const p = place || (t && t.destination); if (!p) return R('Which place? For example: “places to visit in Jaipur”.');
      learnPlace(p); this.save(m);
      const g = guideFor(p), city = g && !g.auto;
      if (want === 'food' || want === 'shopping' || want === 'activities') {
        const list = g ? g[want] || [] : [];
        if (list.length) return R(`${want === 'food' ? 'Must-try food' : want === 'shopping' ? 'Shopping' : 'Things to do'} in <b>${esc(city ? g.name : g.mapState || p)}</b>:<ul>${list.slice(0, 6).map(([n, d]) => `<li><b>${esc(n)}</b> · ${esc(d)}</li>`).join('')}</ul>`, [`Places to visit in ${p}`, `Weather in ${p}`]);
      }
      let near = []; try { near = await Nearby.find(p); } catch (e) { }
      const own = city ? g.attractions.slice(0, 4).map(([n, d]) => `<li><b>${esc(n)}</b> · ${esc(d)}</li>`) : [];
      const nb = near.filter(x => !own.some(o => o.includes(Util.esc(x.n)))).slice(0, 7 - own.length).map(x => `<li><b>${esc(x.n)}</b> · ${esc(x.type)}${x.km >= 1 ? ', ' + x.km + ' km' : ''}</li>`);
      if (own.length || nb.length) return R(`Top places in and around <b>${esc(p)}</b>:<ul>${own.concat(nb).join('')}</ul>`, [{ label: `Plan ${p}`, act: this.act(() => this.go(() => Planner.open({ fresh: true, dest: p }))) }, `Famous food in ${p}`, `Best time to visit ${p}`]);
      const w = await this.wiki(p); if (w) return R(`About <b>${esc(w.title)}</b>: ${esc(w.text)}`, [`Weather in ${p}`]);
      return R(`I couldn't load places for ${esc(p)} right now. Check your internet and ask again.`);
    }

    // any place in India: a full travel card (about, state, best time, food, top places nearby)
    mm = raw.match(/\b(?:tell me (?:something )?about|tell about|what is|whats|who is|about|details? (?:of|about)|info(?:rmation)? (?:on|about)|history of|story of|explain)\s+(.+?)[?.!]*$/i)
      || raw.match(/^(.+?)\s+(?:ke baare me(?:in)?|ke bare me(?:in)?|kya hai|details|info|history|ki jankari|batao|bataiye)\b.*$/i);
    const topic = mm ? mm[1].replace(/\b(place|city|town|trip)\b/gi, '').trim() : place && q.trim().split(' ').length <= 4 ? raw.trim().replace(/[?.!]+$/, '') : place;
    if (topic) {
      const pl = place || topic, cd = await this.card(pl, topic);
      if (cd) { learnPlace(pl); this.save(m); return R(cd, this.placeChips(pl)); }
      return R(`I couldn't find <b>${esc(pl)}</b>. Check the spelling, or try the nearest town.`);
    }
    // any other short message may just be a place name ("Konark", "Hampi ruins"): look it up
    const guess = place || (q.trim().split(' ').length <= 4 ? raw.trim().replace(/[?.!]+$/, '') : '');
    if (guess) { const cd = await this.card(guess, q.trim().split(' ').length <= 4 ? raw.trim().replace(/[?.!]+$/, '') : guess); if (cd) { learnPlace(guess); this.save(m); return R(cd, this.placeChips(guess)); } }
    return R("I'm still learning, so I didn't get that. Try asking about places, food, weather, distance, budget or your trip plan.", this.suggest(m));
  },

  /** everything a traveller needs about one place, from the app's guides + live OpenStreetMap + Wikipedia */
  async card(p, topic) {
    const esc = Util.esc, g = guideFor(p), city = g && !g.auto, hit = PLACES.find(x => x.v.toLowerCase() === String(p).toLowerCase());
    const state = city ? g.state : g && g.auto ? (g.state === 'India' ? '' : g.state) : hit && hit.meta !== 'State' && hit.meta !== 'Guide available' ? hit.meta : '';
    const [w, near] = await Promise.all([this.within(this.wikiFull(topic || p), 12000, null), this.within(Nearby.find(p), 6000, [])]);
    const food = (g && g.food || []).slice(0, 3).map(x => x[0]);
    const own = city ? g.attractions.slice(0, 3).map(x => x[0]) : [];
    const sights = own.concat((near || []).map(x => x.n).filter(n => !own.includes(n))).slice(0, 6);
    if (!w && !g && !sights.length) return null;
    const title = w ? w.title : p;
    this._story = w ? w.title : null;
    return `${w && w.img ? `<img class="sya-img" src="${Util.url(w.img)}" alt="${esc(title)}" loading="lazy" onerror="this.remove()">` : ''}<b class="sya-pt">${esc(title)}</b>${state ? ` · ${esc(state)}` : w && w.desc ? ` · ${esc(w.desc)}` : ''}<br>${w ? esc(w.text) : g && g.tagline ? esc(g.tagline) : ''}
      <ul>${sights.length ? `<li><b>See:</b> ${esc(sights.join(', '))}</li>` : ''}${food.length ? `<li><b>Eat:</b> ${esc(food.join(', '))}</li>` : ''}<li>${this.seasonFor(p).replace(/^Best time for <b>.*?<\/b>: /, '<b>Best time:</b> ')}</li></ul>`;
  },
  /** chips under a place card: the full Place story (history, photos, read aloud) + more */
  placeChips(pl) {
    const out = [];
    if (this._story) { const t = this._story; out.push({ label: 'Read the place story', act: this.act(() => Stories.openPlace(t)) }); }
    out.push({ label: `Plan ${pl}`, act: this.act(() => this.go(() => Planner.open({ fresh: true, dest: pl }))) }, `Places to visit in ${pl}`, `Weather in ${pl}`);
    return out;
  },
  /** a short, useful note for one activity: what it is + practical tips */
  async describe({ title, place, from, to, mode, time, dest }) {
    const all = (title + ' ' + place).toLowerCase(), out = [];
    if ((from || to) && !place) {
      out.push(`Travel ${from ? 'from ' + from + ' ' : ''}${to ? 'to ' + to : ''}${mode ? ' by ' + mode.toLowerCase() : ''}.`);
      try { const a = await RouteMap.geocode(from || dest, ''), b = await RouteMap.geocode(to || dest, ''); const rd = a && b && await RouteMap.road([a, b]); if (rd) out.push(`About ${Math.round(rd.km)} km, roughly ${rd.min >= 60 ? Math.floor(rd.min / 60) + ' h ' + Math.round(rd.min % 60) + ' min' : Math.round(rd.min) + ' min'} by road.`); } catch (e) { }
      out.push('Carry water and snacks, keep phones charged, and plan a tea break every 2–3 hours.');
      return out.join(' ');
    }
    const w = await this.wiki(place && place.toLowerCase() !== String(dest).toLowerCase() ? place : title) || (title ? await this.wiki(title) : null);
    if (w) out.push(w.text.split(/(?<=\.)\s/).slice(0, 2).join(' '));
    const tip = [[/temple|mandir|church|mosque|masjid|gurudwara|dargah|monastery|shrine/, 'Dress modestly and remove footwear before entering. Mornings are calmer.'],
      [/fort|palace|qila|mahal|museum|heritage|ruins|monument/, 'Go early to avoid crowds and heat. Wear comfortable shoes; a local guide brings the history alive.'],
      [/waterfall|falls|trek|hike|peak|valley|pass/, 'Wear shoes with good grip, carry water, and stay away from slippery rocks.'],
      [/beach|island|sea|coast/, 'Sunset is the best time. Carry sunscreen and follow lifeguard flags before swimming.'],
      [/lake|dam|river|boat|ghat/, 'Lovely at sunrise or sunset. Check boating timings and wear a life jacket.'],
      [/market|bazaar|shopping|mall/, 'Bargain politely at street stalls and keep some cash for small shops.'],
      [/lunch|dinner|breakfast|cafe|restaurant|dhaba|food|eat/, `Try a local dish${dest ? ' of ' + dest : ''}. Busy places usually mean fresh food.`],
      [/hotel|check.?in|stay|resort|homestay/, 'Keep your ID ready for check-in and confirm the booking a day before.'],
      [/park|garden|zoo|sanctuary|wildlife|safari/, 'Best visited in the morning; carry binoculars for birds and animals.'],
      [/view ?point|sunset|sunrise|minar|tower|hill|scenery|panoram/, 'Reach 30 minutes before sunrise or sunset for the best light and photos.']].find(([re]) => re.test(all));
    if (tip) out.push(tip[1]);
    if (time) { const h = +time.split(':')[0]; if (h >= 11 && h <= 15 && /fort|trek|beach|market|view|dam/.test(all)) out.push('It can be hot at this hour; carry a cap and water.'); }
    if (!out.length) out.push(`${title || place}${dest ? ' in ' + dest : ''}. Check timings and entry fee before you go, and carry water and some cash.`);
    else out.push('Check opening hours and entry fee before you go.');
    return out.join(' ');
  },
  seasonFor(p) {
    const s = (p + ' ' + ((guideFor(p) || {}).state || '')).toLowerCase(), e = Util.esc(p);
    if (/leh|ladakh|spiti/.test(s)) return `Best time for <b>${e}</b>: <b>May to September</b>. Roads open in summer; winter is extremely cold and many passes close.`;
    if (/himachal|uttarakhand|sikkim|darjeeling|shimla|manali|mussoorie|nainital|kashmir|gangtok/.test(s)) return `Best time for <b>${e}</b>: <b>March to June</b> for pleasant weather, <b>December to February</b> for snow. Avoid July–August (landslides in rain).`;
    if (/goa|andaman|gokarna|varkala|pondicherry|puducherry/.test(s)) return `Best time for <b>${e}</b>: <b>November to February</b>. Sunny and pleasant. June–September is monsoon: green but water sports close.`;
    if (/rajasthan|jaipur|udaipur|jodhpur|jaisalmer|pushkar/.test(s)) return `Best time for <b>${e}</b>: <b>October to March</b>. April–June is very hot (over 40°C).`;
    if (/kerala|munnar|alleppey|coorg|ooty|karnataka/.test(s)) return `Best time for <b>${e}</b>: <b>September to March</b>. Monsoon (June–August) is lush and green, good for Ayurveda, but rainy.`;
    if (/meghalaya|shillong|assam|arunachal/.test(s)) return `Best time for <b>${e}</b>: <b>October to April</b>. Monsoon brings very heavy rain.`;
    return `Best time for <b>${e}</b>: usually <b>October to March</b>, when it is cool and dry. Summer (April–June) can be hot; monsoon is July–September.`;
  },
  async wikiFull(topic) {
    const sum = async t => {
      try {
        const j = await Nearby.getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(String(t).trim().replace(/\s+/g, '_')), {}, 7000);
        if (!j || j.type === 'disambiguation' || !j.extract) return null;
        return { title: j.title, text: j.extract.split(/(?<=\.)\s/).slice(0, 3).join(' '), img: j.thumbnail && j.thumbnail.source, desc: j.description || '', geo: !!j.coordinates };
      } catch (e) { return null; }
    };
    const t = String(topic || '').trim(); if (!t) return null;
    let w = await sum(t.replace(/\b\w/g, c => c.toUpperCase()));
    if (!w) {
      try {
        const s = await Nearby.getJSON('https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=3&format=json&origin=*&srsearch=' + encodeURIComponent(t + ' India'), {}, 7000);
        const hit = s && s.query && s.query.search && s.query.search[0];
        if (hit) w = await sum(hit.title);
      } catch (e) { }
    }
    return w;
  },
  /** wait for a promise, but never longer than ms (then use the fallback) */
  within(pr, ms, fb) { return Promise.race([pr.catch(() => fb), new Promise(r => setTimeout(() => r(fb), ms))]); },
  async wiki(topic) {
    try {
      const j = await Nearby.getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(String(topic).trim().replace(/\s+/g, '_')), {}, 8000);
      if (!j || j.type === 'disambiguation' || !j.extract) return null;
      return { title: j.title, text: j.extract.split(/(?<=\.)\s/).slice(0, 3).join(' ') };
    } catch (e) { return null; }
  },
  hello(m) { const h = new Date().getHours(); return `${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}${m.name ? ', ' + Util.esc(m.name.split(' ')[0]) : ''}!`; },
  suggest(m) {
    const t = this.trip(), fav = Object.entries(m.likes).sort((a, b) => b[1] - a[1]).map(x => x[0])[0];
    const s = [];
    if (t) s.push("What's my plan today?");
    s.push(fav ? `Places to visit in ${fav}` : 'Suggest a weekend trip');
    s.push(t ? `Weather in ${t.destination}` : 'Best time to visit Manali');
    s.push('Distance from Delhi to Jaipur', 'Budget for Goa 3 days 4 people');
    return s.slice(0, 5);
  },
  go(fn) { Nav.back(() => setTimeout(fn, 120)); },

  /* ---------- chat screen ---------- */
  /** opts.popup: drop down from the top like a notification (used inside the planner, not on the home pages) */
  open(opts = {}) {
    const ov = $('#siya'), scrim = $('#syaScrim');
    ov.classList.toggle('sya-pop', !!opts.popup);
    if (opts.popup) { scrim.hidden = false; requestAnimationFrame(() => scrim.classList.add('on')); }
    this.closing = false;
    UI.openOverlay('siya', () => { this.closing = true; const inp = $('#syaIn'); if (inp) inp.blur(); scrim.classList.remove('on'); setTimeout(() => { if (!ov.classList.contains('open')) { ov.style.height = ''; ov.style.top = ''; ov.style.bottom = ''; const ft = $('#siya .sya-foot'); if (ft) ft.style.paddingBottom = ''; } this.closing = false; }, 360); setTimeout(() => { if (!ov.classList.contains('open')) { scrim.hidden = true; ov.classList.remove('sya-pop'); } }, 380); });
    if (!opts.popup) setTimeout(() => this.burst($('#siya .sya-logo')), 380);
    const m = this.mem(), log = $('#syaLog');
    $('#syaVoice').classList.toggle('on', !!m.voice);
    if (!m.msgs.length) this.add('siya', `${this.hello(m)} I'm <b>ENVI</b>, your travel buddy. Ask me about places, food, weather, distance, budget or your trip.`, this.suggest(m), true);
    else { log.innerHTML = ''; m.msgs.forEach(x => this.paint(x.who, x.html, [])); this.chips(this.suggest(m)); }
    this.toEnd(false);
    setTimeout(() => $('#syaIn').focus({ preventScroll: true }), 300);
  },
  toEnd(smooth) {
    const sc = $('#siya .sya-body'); if (!sc) return;
    const go = () => sc.scrollTo({ top: sc.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    go(); requestAnimationFrame(go); setTimeout(go, 320);          // again after the keyboard / layout settles
  },
  paint(who, html, chips) {
    const log = $('#syaLog'), d = document.createElement('div');
    d.className = 'sya-msg ' + who; d.innerHTML = who === 'siya' ? `<span class="sya-av" aria-hidden="true"></span><div class="sya-b">${html}</div>` : `<div class="sya-b">${html}</div>`;
    log.appendChild(d); this.chips(chips); this.toEnd(true);
  },
  chips(list) {
    const box = $('#syaChips'); if (!box) return;
    box.innerHTML = (list || []).map(c => typeof c === 'string' ? `<button class="chip" data-say="${Util.esc(c)}">${Util.esc(c)}</button>` : `<button class="chip act" data-act="${c.act}">${icon('arrowR', 'sm')}${Util.esc(c.label)}</button>`).join('');
  },
  add(who, html, chips, keep = true) {
    this.paint(who, html, chips);
    if (keep) { const m = this.mem(); m.msgs.push({ who, html }); this.save(m); }
  },
  async send(text) {
    text = String(text || '').trim().slice(0, 300); if (!text || this.busy) return;
    this.busy = true; $('#syaIn').value = '';
    this.add('me', Util.esc(text), []);
    const typing = document.createElement('div'); typing.className = 'sya-msg siya typing'; typing.innerHTML = `<span class="sya-av"></span><div class="sya-b"><i></i><i></i><i></i></div>`;
    $('#syaLog').appendChild(typing); this.toEnd(true);
    const job = this.job = (this.job || 0) + 1; this.thinking(true);
    let r; try { r = await Promise.all([this.reply(text), new Promise(z => setTimeout(z, 450))]).then(x => x[0]); } catch (e) { r = { html: 'Sorry, something went wrong. Please try again.', chips: [] }; }
    if (job !== this.job) return;                                   // stopped by the user: drop this answer
    typing.remove(); this.thinking(false); this.add('siya', r.html, r.chips); this.busy = false;
    if (this.mem().voice) this.speak(r.html);
  },
  /** the light round the ENVI box, like a smart speaker: 'listen', 'think', 'speak' or '' (drawn in 01b_design.html) */
  glow(state) { const b = $('#syaBox'); if (b) b.dataset.glow = state || ''; },
  /** the send button turns into a stop button while ENVI is thinking */
  thinking(on) {
    this.glow(on ? 'think' : '');
    const b = $('#syaSend'); if (!b) return;
    b.classList.toggle('stop', on); b.innerHTML = on ? '<span class="sya-stop" aria-hidden="true"></span>' : icon('send');
    b.setAttribute('aria-label', on ? 'Stop ENVI' : 'Send'); b.type = on ? 'button' : 'submit';
  },
  stop() {
    if (!this.busy) return;
    this.job++; this.busy = false; this.thinking(false);
    const t = $('#syaLog .sya-msg.typing'); if (t) t.remove();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    this.add('siya', '<span class="sya-stopped">Stopped. Ask me something else whenever you like.</span>', this.suggest(this.mem()));
  },
  speak(html) {
    if (!('speechSynthesis' in window)) return;
    const d = document.createElement('div'); d.innerHTML = html; const u = new SpeechSynthesisUtterance(d.textContent.slice(0, 400));
    const v = speechSynthesis.getVoices().find(v => /en-IN/i.test(v.lang) && /female|heera|veena|neerja|swara/i.test(v.name)) || speechSynthesis.getVoices().find(v => /en-IN/i.test(v.lang));
    if (v) u.voice = v; u.lang = v ? v.lang : 'en-IN'; u.rate = 1.02;
    this.utt = u; u.onstart = () => { if (this.utt === u && !this.busy) this.glow('speak'); };
    u.onend = u.onerror = () => { if (this.utt === u && $('#syaBox').dataset.glow === 'speak') this.glow(''); };
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  },
  listen() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, b = $('#syaMic');
    if (!SR) return UI.toast('Voice input is not available in this browser.');
    if (this.rec) { this.rec.stop(); return; }
    const r = this.rec = new SR(); r.lang = 'en-IN'; r.interimResults = true; r.maxAlternatives = 1;
    b.classList.add('on'); this.glow('listen');
    r.onresult = e => { const s = Array.from(e.results).map(x => x[0].transcript).join(' '); $('#syaIn').value = s; if (e.results[e.results.length - 1].isFinal) this.send(s); };
    r.onerror = () => UI.toast('Could not hear you. Allow the microphone and try again.');
    r.onend = () => { b.classList.remove('on'); this.rec = null; if ($('#syaBox').dataset.glow === 'listen') this.glow(''); };
    r.start();
  },
  /** ENVI's mark: an Envelora stamp with the V in the middle, cut into tiny puzzle pieces */
  /** the stamp drawing (Envelora V in the middle); p = id prefix so it can sit in several SVGs */
  stampInner(p) {
    const holes = r => { const o = []; for (let i = 3; i < 60; i += 6) o.push(`<circle cx="${i}" cy="0" r="${r}"/><circle cx="${i}" cy="60" r="${r}"/><circle cx="0" cy="${i}" r="${r}"/><circle cx="60" cy="${i}" r="${r}"/>`); return o.join(''); };
    // a fine gold line runs round the perforated edge, so the stamp shows clearly on white
    return `<defs><mask id="${p}h"><rect width="60" height="60" fill="#fff"/><g fill="#000">${holes(2.25)}</g></mask><mask id="${p}o"><rect width="60" height="60" fill="#fff"/><g fill="#000">${holes(1.45)}</g></mask><linearGradient id="${p}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e3a6"/><stop offset="1" stop-color="#b48f45"/></linearGradient><radialGradient id="${p}b" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#22405f"/><stop offset="1" stop-color="#0D1B2A"/></radialGradient></defs>`
      + `<rect width="60" height="60" fill="#a8843c" mask="url(#${p}o)"/><rect x=".8" y=".8" width="58.4" height="58.4" fill="#F5EBD3" mask="url(#${p}h)"/><rect x="5.5" y="5.5" width="49" height="49" rx="2" fill="url(#${p}b)"/><rect x="8" y="8" width="44" height="44" rx="1" fill="none" stroke="url(#${p}g)" stroke-width=".9" stroke-dasharray="2 1.4"/>`
      + `<g transform="translate(17.9 12.5) scale(.55)" fill="none" stroke="url(#${p}g)" stroke-linecap="round"><path d="M4 6 L22 42" stroke-width="2.6"/><path d="M40 4 L22 42" stroke-width="4"/><circle cx="22" cy="45.5" r="3.4" fill="url(#${p}g)" stroke="none"/></g>`
      + `<text x="30" y="49.6" text-anchor="middle" font-family="Georgia,serif" font-size="4.6" letter-spacing="1.6" fill="#e9d29c">ENVI</text>`;
  },
  stampSVG() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">${this.stampInner('s')}</svg>`; },
  /** 3×3 jigsaw pieces with knobs; neighbours share the exact same curve, so they lock together */
  jigsaw() {
    if (this._jig) return this._jig;
    const n = 3, S = 60 / n, sign = () => (Math.random() < .5 ? -1 : 1);
    const h = Array.from({ length: n - 1 }, () => Array.from({ length: n }, sign)), v = Array.from({ length: n }, () => Array.from({ length: n - 1 }, sign));
    const f = x => +x.toFixed(2);
    const edge = (x0, y0, x1, y1, bx, by) => {
      if (!bx && !by) return `L${f(x1)} ${f(y1)}`;
      const P = (t, o) => `${f(x0 + (x1 - x0) * t + bx * o)} ${f(y0 + (y1 - y0) * t + by * o)}`;
      return `L${P(.35, 0)}C${P(.45, 0)} ${P(.28, .24)} ${P(.5, .24)}C${P(.72, .24)} ${P(.55, 0)} ${P(.65, 0)}L${P(1, 0)}`;
    };
    const pieces = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const x = c * S, y = r * S;
      const d = `M${x} ${y}` + edge(x, y, x + S, y, 0, r > 0 ? h[r - 1][c] * S : 0) + edge(x + S, y, x + S, y + S, c < n - 1 ? v[r][c] * S : 0, 0)
        + edge(x + S, y + S, x, y + S, 0, r < n - 1 ? h[r][c] * S : 0) + edge(x, y + S, x, y, c > 0 ? v[r][c - 1] * S : 0, 0) + 'Z';
      const cx = c - 1, cy = r - 1, ang = Math.atan2(cy || (Math.random() - .5), cx || (Math.random() - .5)), far = 20 + Math.random() * 14;
      pieces.push({ d, dx: Math.cos(ang) * far, dy: Math.sin(ang) * far, rot: Math.round((Math.random() - .5) * 160) });
    }
    // one shared, hidden set of drawings: the stamp + a clip shape per piece
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.setAttribute('aria-hidden', 'true'); defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    defs.innerHTML = `<defs><symbol id="spzStamp" viewBox="0 0 60 60">${this.stampInner('sz')}</symbol>${pieces.map((p, i) => `<clipPath id="pzc${i}"><path d="${p.d}"/></clipPath>`).join('')}</defs>`;
    document.body.appendChild(defs);
    return (this._jig = pieces);
  },
  /** put the jigsaw stamp into an element */
  puzzle(el) {
    if (!el || el.dataset.pz) return; el.dataset.pz = '1';
    const P = this.jigsaw();
    // a whole stamp sits underneath, so no hairline shows between pieces when they are together
    el.innerHTML = `<svg class="pzs" viewBox="0 0 60 60" overflow="visible" aria-hidden="true"><use class="pz-base" href="#spzStamp" width="60" height="60"/>${P.map((p, i) => `<g class="pz" style="--dx:${p.dx.toFixed(1)}px;--dy:${p.dy.toFixed(1)}px;--rot:${p.rot}deg;--dl:${(i * 18) % 90}ms"><use href="#spzStamp" width="60" height="60" clip-path="url(#pzc${i})"/></g>`).join('')}</svg>`;
  },
  /** pieces fly apart and come back together, then run fn */
  burst(el, fn) {
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return fn && fn();
    el.classList.remove('boom'); void el.offsetWidth; el.classList.add('boom');
    clearTimeout(el._b); el._b = setTimeout(() => el.classList.remove('boom'), 950);
    if (fn) setTimeout(fn, 180);
  },
  init() {
    if (!$('#siya')) return;
    document.documentElement.style.setProperty('--spz-img', `url("data:image/svg+xml,${encodeURIComponent(this.stampSVG())}")`);
    $$('.spz').forEach(el => this.puzzle(el));
    // the search bar on the home pages: tap → the stamp breaks apart and ENVI opens
    const bar = $('#siyaBar');
    if (bar) {
      bar.onclick = () => this.burst($('#siyaBarPz'), () => this.open());
      // the bar stays at the top while you scroll (the switch scrolls away under it)
      // the switch and the bar both stay at the top while you scroll, as one panel
      const sw = $('#modeSwitch'), root = document.documentElement;
      // frosted glass behind the pinned toggle + bar: the page blurs as it scrolls underneath
      const glass = document.createElement('div'); glass.className = 'pin-glass'; glass.setAttribute('aria-hidden', 'true'); $('#app').appendChild(glass);
      const fit = () => root.style.setProperty('--ms-h', Math.round(sw.getBoundingClientRect().height) + 'px');
      fit(); if (window.ResizeObserver) new ResizeObserver(fit).observe(sw); addEventListener('resize', fit);
      const stuck = () => { const tb = parseFloat(getComputedStyle(root).getPropertyValue('--topbar-h')) || 62, on = scrollY > 4 && sw.getBoundingClientRect().top <= tb + 9; sw.classList.toggle('stuck', on); bar.classList.toggle('stuck', on); glass.classList.toggle('on', on); };
      addEventListener('scroll', stuck, { passive: true }); stuck();
      bar.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bar.click(); } };
      const tips = ['Know about places, search destinations, plan trips & more', 'Know about Hampi', 'Search destination: Manali', 'Plan a trip to Goa', 'Find places to visit in Jaipur', 'Check weather in Shimla', 'Find distance from Delhi to Jaipur', 'Discover famous food in Amritsar', 'Plan a budget for Udaipur', 'Find the best time to visit Kerala', "Check today's plan"].map(x => x + ' with ENVI');
      let ti = 0; clearInterval(this._ph);
      // the hint scrolls up every 3 seconds, like a ticker
      this._ph = setInterval(() => {
        const ph = $('#siyaBarPh'); if (!ph || document.hidden) return; ti = (ti + 1) % tips.length;
        ph.classList.add('out');
        setTimeout(() => { ph.textContent = tips[ti]; ph.classList.remove('out'); ph.classList.add('in'); void ph.offsetWidth; ph.classList.remove('in'); }, 280);
      }, 3000);
    }
    $('#syaMic').innerHTML = icon('mic'); $('#siyaBar .sb-search') && ($('#siyaBar .sb-search').innerHTML = icon('search')); $('#syaSend').innerHTML = icon('send'); $('#syaVoice').innerHTML = icon('volume');
    $('#syaIn').addEventListener('focus', () => { [80, 250, 500, 800, 1200].forEach(t => setTimeout(() => { this.fitKb && this.fitKb(); this.toEnd(false); }, t)); });
    $('#syaIn').addEventListener('blur', () => setTimeout(() => this.fitKb && this.fitKb(), 200));
    // keep the chat (and the box you type in) above the phone keyboard, even where the page doesn't shrink for it
    const fitKb = () => {
      const ov = $('#siya'), vv = window.visualViewport, foot = $('#siya .sya-foot'); if (!ov || !vv || !foot) return;
      if (!ov.classList.contains('open') || this.closing) return;   // closing: leave the layout alone so it doesn't jump
      ov.style.height = ''; ov.style.top = ''; ov.style.bottom = ''; foot.style.paddingBottom = '';
      // how much of ENVI's screen is hidden under the keyboard (measured, so it works in every browser)
      const visBottom = vv.offsetTop + vv.height, hidden = Math.ceil(ov.getBoundingClientRect().bottom - visBottom);
      if (hidden > 4) {
        if (ov.classList.contains('sya-pop')) ov.style.height = Math.max(240, ov.getBoundingClientRect().height - hidden - 8) + 'px';
        else foot.style.paddingBottom = (hidden + 12) + 'px';
      }
      this.toEnd(false);
    };
    this.fitKb = fitKb;
    if (window.visualViewport) { visualViewport.addEventListener('resize', fitKb); visualViewport.addEventListener('scroll', fitKb); }
    $('#syaForm').onsubmit = e => { e.preventDefault(); if (this.busy) return this.stop(); this.send($('#syaIn').value); };
    $('#syaSend').addEventListener('click', e => { if (this.busy) { e.preventDefault(); this.stop(); } });
    $('#syaMic').onclick = () => this.listen();
    $('#syaVoice').onclick = () => { const m = this.mem(); m.voice = !m.voice; this.save(m); $('#syaVoice').classList.toggle('on', m.voice); UI.toast(m.voice ? 'ENVI will read her replies aloud.' : 'Voice replies off.'); if (!m.voice && 'speechSynthesis' in window) speechSynthesis.cancel(); };
    $('#syaClear').onclick = e => UI.armed(e.currentTarget, () => { const m = this.mem(); m.msgs = []; this.save(m); $('#syaLog').innerHTML = ''; this.add('siya', `Chat cleared. ${this.hello(m)} How can I help?`, this.suggest(m)); }, 'Tap again');
    document.addEventListener('click', e => {
      const s = e.target.closest('#syaChips [data-say]'); if (s) return this.send(s.dataset.say);
      const a = e.target.closest('[data-act]'); if (a && a.closest('#siya') && this.acts[a.dataset.act]) this.acts[a.dataset.act]();
    });
  }
};
