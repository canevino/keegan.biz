(() => {
  'use strict';
  const source = window.DESIGN_PORTFOLIO;
  if (!Array.isArray(source) || !source.length) return;
  const sourceById = Object.fromEntries(source.map(project => [project.id, project]));
  const from = (project, chapter, slide) => sourceById[project].chapters[chapter].slides[slide];
  const image = (title, src, alt) => ({type: 'image', title, src, alt});

  // Curated spreads use the existing source objects. No image path is rewritten.
  // Unfeatured source artwork remains available in the expandable archive.
  const studies = [
    {
      id: 'triennial', name: 'Triennial 2025', title: 'Triennial 2025',
      tagline: 'Campaign design for the Boston Public Art Triennial',
      role: 'I adapted Siena Scarff Design’s identity for print, transit, signage, and digital screens.',
      cover: sourceById.triennial.cover,
      spreads: [
        {title: 'In the city', summary: 'The campaign appeared on MBTA buses and street-level signs around Boston.', kind: 'feature', items: [
          image('MBTA bus wrap in Boston', from('triennial',1,2).back, 'Photograph of an MBTA bus carrying the Triennial campaign'),
          from('triennial',0,0)
        ]},
        {title: 'Across formats', summary: 'The same type and colors, adjusted for different sizes, locations, and amounts of information.', kind: 'wide', items: [
          image('More Fun Is Here / MBTA bus wrap', from('triennial',1,2).front, from('triennial',1,2).alt), from('triennial',1,0), from('triennial',1,1)
        ]},
        {title: 'Event graphics', summary: 'I extended the existing system for a walking tour and an exhibition with Boston Cyberarts.', kind: 'pair', items: [
          from('triennial',2,0), from('triennial',2,1)
        ]}
      ],
      story: [
        ['Campaign system', 'I adapted the More ___ identity across a citywide public art exhibition. Siena Scarff Design developed the brand guidelines. I applied them to bus wraps, digital kiosks, A-frames, window posters, and a map showing twenty artist locations across nine neighborhoods. Each piece needed to work at a different distance and carry a different amount of information.', 'After the Triennial closed, I updated the window poster shown here to keep directing visitors to Swoon’s installation.'],
        ['Extensions', 'For individual events, I used the same identity in new formats. The Art + Stroll walking-tour flyer uses an edited Boston skyline, with an animated version for social media. Public Processes brought the system to a co-presented exhibition with Boston Cyberarts, pairing it with an architectural drawing and model.'],
        ['Credits', 'Design and production by Keegan Andrulis. Brand guidelines by Siena Scarff Design. Produced in-house at the Boston Public Art Triennial, 2025.']
      ]
    },
    {
      id: 'making-public', name: 'Making Public', title: 'Making Public',
      tagline: 'Event design for the Triennial’s October 2025 convening',
      role: 'I designed the event materials using artwork made in a youth workshop.',
      cover: from('triennial',3,1).front,
      spreads: [
        {title: 'At the event', summary: 'The visual identity appeared on printed materials and throughout the convening.', kind: 'feature', items: [
          from('triennial',3,3), from('triennial',3,1)
        ]},
        {title: 'Across print and digital', summary: 'A banner and social graphics using artwork developed in a youth workshop.', kind: 'wide', items: [
          from('triennial',3,0), from('triennial',3,2)
        ]}
      ],
      story: [
        ['Making Public', 'I designed the print and digital materials for Making Public, the Triennial’s October 2025 convening at Roxbury Community College. Source imagery came from a youth workshop led by Ñ Press with NUBE East Boston, part of Gabriel Sosa’s Triennial project. I adapted this material for posters, wayfinding, a program handout, a QR flyer, a newsletter ad, and the event banner.'],
        ['Credits', 'Design by Keegan Andrulis. Source imagery created at a youth workshop with Ñ Press and NUBE East Boston for Gabriel Sosa’s project Ñ Press. Event photography by Annielly Camargo. Produced in-house at the Boston Public Art Triennial, 2025.']
      ]
    },
    {
      id: 'angels', name: 'Better Angels', title: 'Better Angels',
      tagline: 'Identity and printed objects for a participatory installation',
      role: 'I worked with Heather Kapplow on the collateral, map illustration, signage, and takeaways.',
      cover: sourceById.angels.cover,
      spreads: [
        {title: 'The work in use', summary: 'Visitors could take the printed pieces, fold them, and use them during the installation.', kind: 'feature', items: [
          image('Foldout takeaway in use', sourceById.angels.cover, 'Visitors with the Better Angels printed takeaway'),
          from('angels',1,0)
        ]},
        {title: 'Takeaways', summary: 'The foldout carries information and instructions. A separate paper whistle lets visitors call the angels.', kind: 'pair', items: [
          from('angels',2,0), from('angels',2,1)
        ]},
        {title: 'On site', summary: 'The identity extended to interpretive signs and visitor participation.', kind: 'feature', items: [
          from('angels',3,0), from('angels',3,1), from('angels',3,5)
        ]}
      ],
      story: [
        ['The installation', 'Better Angels is a participatory pop-up installation by Boston artist Heather Kapplow, commissioned by the Boston Public Art Triennial. Inflatable clouds, a set of gates, and a cast of angels invited visitors to pause, connect, and reflect. I worked with the artist on the identity, and with fabricators on the physical takeaways and signage.'],
        ['Printed work', 'The identity appears on flyers, rack cards, interpretive and directional signs, a T-shirt, and a preview render. I drew a map to locate the installation and a simple illustration of the inflatable structures. Triennial staff hand tie-dyed the shirts I designed. I also edited a Pneuhaus 3D model into a promotional image before the installation was built.'],
        ['Takeaways', 'The Heaven Membership Card is a working paper whistle that visitors could fill out and use to call the angels. A separate foldout card holds the whistle and stands like a set of gates. It includes project information and instructions. Both pieces needed to be cut, folded, and handled as objects.'],
        ['Credits', 'Identity, collateral, and map illustration by Keegan Andrulis. Installation and flyer illustration by Heather Kapplow. Foldout illustration by Bithiah Holton. Foldout sky photograph by Chris Blake. Preview based on a Pneuhaus 3D model, edited by Keegan Andrulis. T-shirts designed by Keegan Andrulis and hand tie-dyed by Triennial staff. Documentation photography by Mel Taing. Commissioned by the Boston Public Art Triennial.']
      ],
      archiveLabel: 'More documentation'
    },
    {
      id: 'winter', name: 'Paul Winter Concert Posters', title: 'Paul Winter Concert Posters',
      tagline: 'Posters for three Paul Winter Consort concerts',
      role: 'I designed each poster around an image connected to the concert’s music.',
      cover: from('winter',0,2).src,
      spreads: [
        {title: 'Three concert posters', summary: 'Each poster uses an image connected to the music, with its own typographic treatment.', kind: 'equal', items: sourceById.winter.chapters[0].slides}
      ],
      notes: {
        'Adventures in the Universe': 'NASA’s Hubble Ultra Deep Field, paired with condensed typography for a concert drawing on Charles Ives.',
        'Spring Equinox Celebration': 'NOAA satellite imagery, with type running around the globe.',
        'This Glorious Earth': 'A Paul Winter Consort archive photograph from Crestone, Colorado.'
      },
      story: [
        ['Adventures in the Universe', 'This concert at Yale’s Woolsey Hall marked Charles Ives’s 150th birthday and drew on his unfinished Universe Symphony. I used the Hubble Ultra Deep Field. Its small patch of apparently empty sky contains thousands of galaxies, which connected to the concert’s musical ideas. Heavy condensed type fills the width of the sheet.'],
        ['Spring Equinox Celebration', 'The image is a NOAA satellite capture of Earth at the vernal equinox, when daylight and darkness are nearly equal at every latitude. I adjusted the image and set the type around the globe. The serif refers to the late 1960s and 1970s, when the Consort formed and released some of its best-known albums.'],
        ['This Glorious Earth', 'For an Earth Day concert at the Cathedral of St. John the Divine, I used an archival photograph of Crestone, Colorado. The Consort recorded its 2007 album This Glorious Earth there, at 11,800 feet in the Sangre de Cristo Mountains. A photograph of the place connected directly to the music. I used the same condensed type as Adventures in the Universe but set it smaller to give more space to the photograph.'],
        ['Credits', 'Design by Keegan Andrulis for the Paul Winter Consort, 2023–2024. Adventures in the Universe image from NASA/ESA’s Hubble Ultra Deep Field. Spring Equinox Celebration image from NOAA GOES-East. This Glorious Earth photograph from the Paul Winter Consort archive.']
      ]
    },
    {
      id: 'prx', name: 'PRX and Radiotopia', title: 'PRX and Radiotopia',
      tagline: 'Podcast promotion and newsletter identity',
      role: 'I designed the Ear Hustle feature artwork, In the Queue logo, and Radiotopia promotion.',
      cover: from('prx',0,0).src,
      spreads: [
        {title: 'Ear Hustle', summary: 'I made the hero artwork for an Apple Podcasts feature on the show’s 2024 election episode.', kind: 'solo', items: [from('prx',0,0)]},
        {title: 'Newsletter and network', summary: 'A newsletter identity and a social graphic for podcast subscriptions.', kind: 'pair', items: [from('prx',1,0),from('prx',1,1)]}
      ],
      story: [
        ['Ear Hustle', 'Ear Hustle is a Radiotopia show made inside San Quentin and a Pulitzer Prize finalist. I wrote a pitch to Apple Podcasts for a feature on its 2024 election episode, in which the team held a presidential poll inside San Quentin. Apple selected it, then needed hero artwork quickly. I used Damien Linnane’s pencil illustration and developed a stars-and-stripes wordmark for the episode.'],
        ['In the Queue', 'In the Queue is the new name and logo I designed for PRX’s monthly newsletter, previously called Storytime. The mark makes a play button from stacked list lines, combining the ideas of listening and a lineup.'],
        ['Radiotopia', 'I made a social graphic featuring four Radiotopia shows to promote ad-free subscriptions on Apple Podcasts.'],
        ['Credits', 'Ear Hustle hero artwork designed by Keegan Andrulis, with illustration by Damien Linnane. In the Queue logo and Radiotopia graphic designed by Keegan Andrulis. Produced at PRX, 2024.']
      ]
    },
    {
      id: 'college', name: 'Earlier work', title: 'Earlier work',
      tagline: 'Selected student work from Trinity College Dublin',
      role: 'Identity, campaign, and illustration projects made during college.',
      cover: from('college',0,2).src,
      spreads: [
        {title: 'Trinity FM', summary: 'A radio-station identity and social graphics for student events.', kind: 'equal', items: sourceById.college.chapters[0].slides},
        {title: 'Fullam Campaign', summary: 'A consistent set of graphics for Gabi Fullam’s student election campaign.', kind: 'equal', items: sourceById.college.chapters[1].slides},
        {title: 'Cane Vino', summary: 'Four illustrated labels sharing one design system.', kind: 'four', items: sourceById.college.chapters[2].slides}
      ],
      story: [
        ['Trinity FM', 'I designed a new identity for Trinity College Dublin’s student radio station and ran its social media. The logo uses a wave motif that reads as a sound wave and broadcast signal. I made seasonal color versions and a series of social graphics for station meetings and live music events, including Arts Block Bash.'],
        ['Fullam Campaign', 'I designed campaign materials for Gabi Fullam’s run for Trinity College Dublin Students’ Union president, which she won on the first count. The campaign focused on racial justice, accessibility, and support for vulnerable students. I made Instagram assets, profile filters, video, and the #ImForFullam treatment. A consistent green, purple, and white palette held the posters, manifesto graphics, and motion together.'],
        ['Cane Vino', 'For a marketing and branding elective, I designed four wine labels using my own illustrations. Each varietal has its own drawing, palette, and cap, selected to suit the wine. The two reds share a deep red cap. Cabernet Sauvignon uses a loose line drawing, and Pinot Noir pairs a watercolor pinecone with floral lettering. Gewürztraminer has a colorful drawing of a house and a green cap. Grenache Rosé uses an abstract drawing and a white cap. The same label structure connects the series.'],
        ['Credits', 'Design and illustration by Keegan Andrulis. Trinity College Dublin.']
      ]
    }
  ];

  const $ = id => document.getElementById(id);
  const overview = $('overview');
  const study = $('study');
  const index = $('work-index');
  const spreadsContainer = $('project-spreads');
  const featureImage = $('feature-image');
  const featureDescription = $('feature-description');
  const dialog = $('art-dialog');
  const dialogImage = $('art-dialog-image');
  let preview = 0;
  let current = -1;
  let lightbox = [];
  let lightboxIndex = 0;

  const node = (tag, cls = '', text = '') => {
    const result = document.createElement(tag);
    if (cls) result.className = cls;
    if (text) result.textContent = text;
    return result;
  };
  const action = (label, handler, cls = 'text-action') => {
    const control = node('button', cls, label);
    control.type = 'button';
    control.addEventListener('click', handler);
    return control;
  };

  function showPreview(i) {
    preview = i;
    const selected = studies[i];
    featureImage.src = selected.cover;
    featureImage.alt = `${selected.name} project preview`;
    featureDescription.textContent = selected.tagline;
    $('feature-open').setAttribute('aria-label', `Open ${selected.name}`);
    index.querySelectorAll('button').forEach((button, position) => {
      const active = position === i;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }
  studies.forEach((project, i) => {
    const control = action('', () => openProject(i), 'work-item');
    control.append(node('span', '', project.name), node('span', 'work-mark', '+'));
    control.querySelector('.work-mark').setAttribute('aria-hidden', 'true');
    control.addEventListener('mouseenter', () => showPreview(i));
    control.addEventListener('focus', () => showPreview(i));
    index.append(control);
  });
  $('feature-open').addEventListener('click', () => openProject(preview));
  $('feature-action').addEventListener('click', () => openProject(preview));
  showPreview(0);

  function artworkSource(item) {
    return item.type === 'image' ? item.src : item.type === 'folder'
      ? '/design/assets/better%20angels%20takeaway%20outside.png' : item.front;
  }
  function alternateSource(item) {
    return item.type === 'folder' ? '/design/assets/better%20angels%20takeaway%20inside.png'
      : (item.back || '');
  }
  function setNativeImageBounds() {
    const currentItem = lightbox[lightboxIndex];
    if (!currentItem) return;
    dialogImage.onload = () => {
      dialogImage.style.setProperty('--native-width', `${dialogImage.naturalWidth}px`);
      dialogImage.style.setProperty('--native-height', `${dialogImage.naturalHeight}px`);
    };
    dialogImage.style.removeProperty('--native-width');
    dialogImage.style.removeProperty('--native-height');
    dialogImage.src = currentItem.src;
    dialogImage.alt = currentItem.alt;
    $('art-dialog-caption').textContent = currentItem.title;
    $('art-dialog-prev').disabled = lightboxIndex <= 0;
    $('art-dialog-next').disabled = lightboxIndex >= lightbox.length - 1;
    if (dialogImage.complete && dialogImage.naturalWidth) dialogImage.onload();
  }
  function openLightbox(src, title, alt) {
    const found = lightbox.findIndex(x => x.src === src);
    if (found < 0) lightbox.push({src, title, alt});
    lightboxIndex = found >= 0 ? found : lightbox.length - 1;
    setNativeImageBounds();
    if (!dialog.open && typeof dialog.showModal === 'function') dialog.showModal();
  }
  function lightboxMove(delta) {
    const next = lightboxIndex + delta;
    if (next < 0 || next >= lightbox.length) return;
    lightboxIndex = next;
    setNativeImageBounds();
  }
  $('art-dialog-prev').addEventListener('click', () => lightboxMove(-1));
  $('art-dialog-next').addEventListener('click', () => lightboxMove(1));
  $('art-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { dialogImage.removeAttribute('src'); });
  document.addEventListener('keydown', event => {
    if (!dialog.open) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); lightboxMove(1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); lightboxMove(-1); }
  });

  function renderArtwork(item, project, featured = false) {
    const figure = node('figure', `artwork${featured ? ' artwork--lead' : ''}`);
    const media = node('div', 'artwork-media');
    const mainSrc = artworkSource(item);
    const altSrc = alternateSource(item);
    const title = item.title.replace(/\s*·\s*interactive model/i, '');
    const titleAlt = item.alt || title;
    const open = action('', () => {
      const showAlt = media.classList.contains('is-switched') ||
        (window.matchMedia('(hover: hover) and (pointer: fine)').matches && media.matches(':hover'));
      openLightbox(showAlt && altSrc ? altSrc : mainSrc, title, titleAlt);
    }, 'artwork-image-button');
    open.setAttribute('aria-label', `Enlarge ${title}`);
    const front = node('img', 'state-front');
    front.src = mainSrc;
    front.alt = titleAlt;
    front.loading = featured ? 'eager' : 'lazy';
    front.decoding = 'async';
    open.append(front);
    if (altSrc) {
      media.classList.add('has-alternate');
      const back = node('img', 'state-back');
      back.src = altSrc;
      back.alt = '';
      back.loading = 'lazy';
      back.decoding = 'async';
      open.append(back);
    }
    media.append(open);
    const caption = node('figcaption', 'artwork-caption');
    const copy = node('div');
    copy.append(node('h3', '', title));
    const description = project.notes?.[title] || item.description;
    if (description) copy.append(node('p', '', description));
    caption.append(copy);
    if (altSrc) {
      const toggle = action(item.type === 'switch' ? 'in use' : item.type === 'folder' ? 'inside' : 'flip', () => {
        const toggled = media.classList.toggle('is-switched');
        toggle.setAttribute('aria-pressed', String(toggled));
        toggle.textContent = toggled ? (item.type === 'switch' ? 'artwork' : item.type === 'folder' ? 'outside' : 'front') :
          (item.type === 'switch' ? 'in use' : item.type === 'folder' ? 'inside' : 'flip');
      }, 'text-action artwork-toggle');
      toggle.setAttribute('aria-pressed', 'false');
      caption.append(toggle);
    }
    figure.append(media, caption);
    lightbox.push({src: mainSrc, alt: titleAlt, title});
    if (altSrc) lightbox.push({src: altSrc, alt: titleAlt, title: `${title} - alternate view`});
    return figure;
  }

  function renderSpread(data, project) {
    const section = node('section', `spread spread--${data.kind}`);
    const heading = node('div', 'spread-heading');
    heading.append(node('h2', '', data.title), node('p', '', data.summary));
    const media = node('div', 'spread-media');
    if (data.kind === 'feature') {
      media.append(renderArtwork(data.items[0], project, true));
      const side = node('div', 'feature-side');
      data.items.slice(1).forEach(item => side.append(renderArtwork(item, project)));
      media.append(side);
    } else if (data.kind === 'wide') {
      media.append(renderArtwork(data.items[0], project, true));
      if (data.items.length > 1) {
        const support = node('div', 'wide-support');
        support.style.setProperty('--count', data.items.length - 1);
        data.items.slice(1).forEach(item => support.append(renderArtwork(item, project)));
        media.append(support);
      }
    } else {
      if (data.kind === 'equal') media.style.setProperty('--count', data.items.length);
      data.items.forEach((item,i) => media.append(renderArtwork(item, project, i === 0)));
    }
    section.append(heading, media);
    return section;
  }

  function archiveItems(project) {
    // Include the remaining documentation without repeating the selected images.
    // Source objects and their paths are never changed.
    if (project.id !== 'angels') return [];
    const usedPaths = new Set(project.spreads.flatMap(spread => spread.items)
      .flatMap(item => [artworkSource(item), alternateSource(item)]).filter(Boolean));
    return sourceById.angels.chapters.flatMap(chapter => chapter.slides).filter(item =>
      ![artworkSource(item), alternateSource(item)].filter(Boolean).some(src => usedPaths.has(src)));
  }
  function renderStory(project) {
    const container = $('project-notes-copy');
    $('project-notes').open = false;
    container.replaceChildren();
    project.story.forEach(([heading, ...paragraphs]) => {
      const section = node('section');
      section.append(node('h3', '', heading));
      paragraphs.forEach(text => section.append(node('p', '', text)));
      container.append(section);
    });
  }
  function renderProject(project) {
    $('study-title').textContent = project.title;
    $('study-tagline').textContent = project.tagline;
    $('study-role').textContent = project.role;
    lightbox = [];
    spreadsContainer.replaceChildren();
    renderStory(project);
    project.spreads.forEach(spread => spreadsContainer.append(renderSpread(spread, project)));
    const rest = archiveItems(project);
    if (rest.length) {
      const details = node('details', 'more-work');
      const summary = node('summary', '', project.archiveLabel || 'Additional work');
      const grid = node('div', 'more-grid');
      rest.forEach(item => grid.append(renderArtwork(item, project)));
      details.append(summary, grid);
      spreadsContainer.append(details);
    }
  }
  function updateAddress() {
    history.pushState(null, '', current < 0 ? '/design/' : `/design/#${studies[current].id}`);
  }
  function openProject(indexValue, fromHistory = false) {
    current = indexValue;
    overview.hidden = true;
    study.hidden = false;
    renderProject(studies[current]);
    if (!fromHistory) updateAddress();
    window.scrollTo({top: 0, behavior: 'instant'});
  }
  function closeProject(fromHistory = false) {
    current = -1;
    study.hidden = true;
    overview.hidden = false;
    if (!fromHistory) updateAddress();
    window.scrollTo({top: 0, behavior: 'instant'});
  }
  function nextProject() { openProject((current + 1) % studies.length); }
  $('all-work').addEventListener('click', () => closeProject());
  $('study-return-end').addEventListener('click', () => closeProject());
  $('study-next-project').addEventListener('click', nextProject);
  $('study-next-end').addEventListener('click', nextProject);
  function readAddress() {
    let id;
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {
      closeProject(true);
      return;
    }
    const i = studies.findIndex(p => p.id === id);
    if (i >= 0) openProject(i, true);
    else closeProject(true);
  }
  window.addEventListener('popstate', readAddress);
  window.addEventListener('hashchange', readAddress);
  readAddress();
})();
