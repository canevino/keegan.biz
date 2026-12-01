(() => {
  'use strict';
  const source = window.DESIGN_PORTFOLIO;
  if (!Array.isArray(source) || !source.length) return;
  const sourceById = Object.fromEntries(source.map(project => [project.id, project]));
  const from = (project, chapter, slide) => sourceById[project].chapters[chapter].slides[slide];

  // Curated spreads use the existing source objects. No image path is rewritten.
  // Unfeatured source artwork remains available in the expandable archive.
  const studies = [
    {
      id: 'triennial', name: 'Triennial 2025', title: 'Triennial 2025',
      tagline: 'Campaign design for the Boston Public Art Triennial',
      role: 'Design and production, working from Siena Scarff Design’s brand guidelines',
      cover: sourceById.triennial.cover,
      spreads: [
        {title: 'Campaign identity', summary: 'The More ___ identity adapted for window posters, A-frames, and digital kiosks.', kind: 'lead', items: [from('triennial',0,0),from('triennial',1,0),from('triennial',1,1)]},
        {title: 'Across formats', summary: 'Transit artwork and event designs using the same type and color system.', kind: 'wide', items: [from('triennial',1,2),from('triennial',2,0),from('triennial',2,1)]}
      ],
      story: [
        ['Campaign system', 'I adapted the More ___ identity across a citywide public art exhibition. Siena Scarff Design developed the brand guidelines. I applied them to bus wraps, digital kiosks, A-frames, window posters, and a map showing twenty artist locations across nine neighborhoods. Each piece needed to work at a different distance and carry a different amount of information.', 'After the Triennial closed, I updated the window poster shown here to keep directing visitors to Swoon’s installation.'],
        ['Extensions', 'For individual events, I used the same identity in new formats. The Art + Stroll walking-tour flyer uses an edited Boston skyline, with an animated version for social media. Public Processes brought the system to a co-presented exhibition with Boston Cyberarts, pairing it with an architectural drawing and model.'],
        ['Credits', 'Design and production by Keegan Andrulis. Brand guidelines by Siena Scarff Design. Produced in-house at the Boston Public Art Triennial, 2025.']
      ]
    },
    {
      id: 'making-public', name: 'Making Public', title: 'Making Public',
      tagline: 'Print and digital design for the Triennial’s 2025 convening',
      role: 'Event design and production for the Boston Public Art Triennial',
      cover: from('triennial',3,1).front,
      spreads: [
        {title: 'Event identity', summary: 'One set of graphics used for the event banner, printed program, social posts, and documentation.', kind: 'wide', items: [from('triennial',3,0),from('triennial',3,1),from('triennial',3,2),from('triennial',3,3)]}
      ],
      story: [
        ['Making Public', 'I designed the print and digital materials for Making Public, the Triennial’s October 2025 convening at Roxbury Community College. Source imagery came from a youth workshop led by Ñ Press with NUBE East Boston, part of Gabriel Sosa’s Triennial project. I adapted this material for posters, wayfinding, a program handout, a QR flyer, a newsletter ad, and the event banner.'],
        ['Credits', 'Design by Keegan Andrulis. Source imagery created at a youth workshop with Ñ Press and NUBE East Boston for Gabriel Sosa’s project Ñ Press. Event photography by Annielly Camargo. Produced in-house at the Boston Public Art Triennial, 2025.']
      ]
    },
    {
      id: 'angels', name: 'Better Angels', title: 'Better Angels',
      tagline: 'Identity, printed objects, and signage for a participatory public artwork',
      role: 'Identity, collateral, map illustration, and production with Heather Kapplow',
      cover: sourceById.angels.cover,
      spreads: [
        {title: 'Identity in use', summary: 'A printed identity designed to accompany an installation that invited visitors to take part.', kind: 'lead', items: [
          {type: 'image', title: 'Foldout takeaway in use', src: sourceById.angels.cover, alt: 'Visitors using the Better Angels foldout takeaway'},
          from('angels',1,1), from('angels',0,0)
        ]},
        {title: 'Printed takeaways', summary: 'A foldout card and paper whistle that visitors could fold, fill out, and use.', kind: 'lead', items: [from('angels',1,0),from('angels',2,0),from('angels',2,1)]},
        {title: 'Signage and participation', summary: 'Interpretive signage and documentation from the installation.', kind: 'lead', items: [from('angels',3,1),from('angels',3,0),from('angels',3,5)]}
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
      tagline: 'Three concert posters for the Paul Winter Consort',
      role: 'Poster design and concert production, 2023–2024',
      cover: from('winter',0,2).src,
      spreads: [
        {title: 'The concert series', summary: 'Each poster uses an image connected to its music and a different typographic treatment.', kind: 'equal', items: sourceById.winter.chapters[0].slides}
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
      tagline: 'Podcast promotion, a newsletter identity, and a network campaign',
      role: 'Graphic design at PRX, 2024',
      cover: from('prx',0,0).src,
      spreads: [
        {title: 'Ear Hustle', summary: 'Hero artwork for an Apple Podcasts feature on the show’s 2024 election episode.', kind: 'wide', items: [from('prx',0,0)]},
        {title: 'In the Queue and Radiotopia', summary: 'A newsletter identity and a social graphic promoting ad-free listening.', kind: 'pair', items: [from('prx',1,0),from('prx',1,1)]}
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
      tagline: 'Student radio, a student election campaign, and wine-label design',
      role: 'Design and illustration at Trinity College Dublin',
      cover: from('college',0,2).src,
      spreads: [
        {title: 'Trinity FM', summary: 'Identity and event graphics made for the student-run radio station.', kind: 'equal', items: sourceById.college.chapters[0].slides},
        {title: 'Fullam Campaign', summary: 'A coordinated series of graphics for Gabi Fullam’s student election campaign.', kind: 'equal', items: sourceById.college.chapters[1].slides},
        {title: 'Cane Vino', summary: 'Four illustrated labels designed as a single wine range.', kind: 'four', items: sourceById.college.chapters[2].slides}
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
    section.append(heading);
    const media = node('div', 'spread-media');
    if (data.kind === 'lead') {
      media.append(renderArtwork(data.items[0], project, true));
      const aside = node('div', 'spread-side');
      data.items.slice(1).forEach(item => aside.append(renderArtwork(item, project)));
      media.append(aside);
    } else if (data.kind === 'wide') {
      media.append(renderArtwork(data.items[0], project, true));
      if (data.items.length > 1) {
        const below = node('div', 'wide-support');
        below.style.setProperty('--count', data.items.length - 1);
        data.items.slice(1).forEach(item => below.append(renderArtwork(item, project)));
        media.append(below);
      }
    } else {
      media.style.setProperty('--count', data.items.length);
      data.items.forEach(item => media.append(renderArtwork(item, project)));
    }
    section.append(media);
    return section;
  }

  function archiveItems(project) {
    if (project.id !== 'angels') return [];
    const used = new Set(project.spreads.flatMap(spread => spread.items));
    return sourceById.angels.chapters.flatMap(chapter => chapter.slides).filter(item => !used.has(item));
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
    const id = decodeURIComponent(location.hash.slice(1));
    const i = studies.findIndex(p => p.id === id);
    if (i >= 0) openProject(i, true);
    else closeProject(true);
  }
  window.addEventListener('popstate', readAddress);
  window.addEventListener('hashchange', readAddress);
  readAddress();
})();
