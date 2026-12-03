import { useCallback, useEffect, useState } from 'react';
import { Countdown } from './components/Countdown';
import { HoneymoonSection } from './components/honeymoon/HoneymoonSection';
import { parseStepIdFromHash } from './hooks/useHashStep';
import { assetUrl } from './utils/assets';
import {
  loadCats,
  scheduleIdle,
  waitForMainPageReady,
} from './utils/loadScheduler';

type LoadStage = 1 | 2 | 3;

function getInitialLoadStage(): LoadStage {
  if (typeof window === 'undefined') return 1;
  const hash = window.location.hash.trim();
  if (hash === '#honeymoon' || parseStepIdFromHash(hash) !== null) {
    return 2;
  }
  return 1;
}

export function App() {
  // Ordered loading pipeline: 1) Main page -> 2) Honeymoon section -> 3) Cats
  const [loadStage, setLoadStage] = useState<LoadStage>(getInitialLoadStage);

  const requestHoneymoonLoad = useCallback(() => {
    setLoadStage((prev) => (prev < 2 ? 2 : prev));
  }, []);

  const handleHoneymoonReady = useCallback(() => {
    setLoadStage((prev) => (prev < 3 ? 3 : prev));
  }, []);

  // Stage 1 -> Stage 2: wait for main page critical resources & initial paint.
  useEffect(() => {
    if (loadStage !== 1) return;
    return waitForMainPageReady(() => {
      setLoadStage((prev) => (prev < 2 ? 2 : prev));
    });
  }, [loadStage]);

  // Safety guard: ensure Stage 3 always runs even if Stage 2 takes unusually long.
  useEffect(() => {
    if (loadStage !== 2) return;
    const fallbackTimer = window.setTimeout(() => {
      setLoadStage((prev) => (prev < 3 ? 3 : prev));
    }, 7000);
    return () => {
      window.clearTimeout(fallbackTimer);
    };
  }, [loadStage]);

  // Stage 3: load cats overlay once main page and honeymoon section are ready.
  useEffect(() => {
    if (loadStage < 3) return;
    return scheduleIdle(() => {
      void loadCats();
    });
  }, [loadStage]);

  useEffect(() => {
    const reveals = document.querySelectorAll('.reveal');

    if (!('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('active'));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('active');
          } else {
            entry.target.classList.remove('active');
          }
        });
      },
      {
        root: null,
        threshold: 0.15,
        rootMargin: '0px 0px -50px 0px',
      }
    );

    reveals.forEach((element) => {
      revealObserver.observe(element);
    });

    return () => {
      revealObserver.disconnect();
    };
  }, []);

  return (
    <>
      {/* Navigation */}
      <nav>
        <div className="container">
          <a href="#" className="nav-logo-link">
            <img
              src={assetUrl('resources/LetJ.webp')}
              alt="L & J Logo"
              width={98}
              height={50}
              fetchPriority="high"
              decoding="async"
              className="nav-logo-img"
            />
          </a>
          <ul className="nav-links">
            <li>
              <a href="#infos-pratiques">Infos Pratiques</a>
            </li>
            <li>
              <a href="#timeline">Programme</a>
            </li>
            <li>
              <a href="#liste-mariage">Liste de mariage</a>
            </li>
            <li>
              <a href="#photos">Photos</a>
            </li>
            <li>
              <a href="#honeymoon" onClick={requestHoneymoonLoad}>
                Voyage de noces
              </a>
            </li>
          </ul>
        </div>
      </nav>

      {/* Section Accueil */}
      <header className="hero">
        <h3>Bienvenue à notre mariage</h3>
        <h1>Loïc &amp; Jeanne</h1>

        <div className="divider-container">
          <img
            src={assetUrl('resources/divider1.webp')}
            alt=""
            width={110}
            height={23}
            decoding="async"
            className="divider-deco"
          />
          <img
            src={assetUrl('resources/divider2.webp')}
            alt=""
            width={110}
            height={35}
            decoding="async"
            className="divider-deco"
          />
        </div>

        <p className="date">Samedi 22 mai 2027</p>

        <Countdown />
      </header>

      {/* Section Infos Pratiques & Contact */}
      <section id="infos-pratiques" className="wedding-section">
        <div className="container">
          <div className="section-header reveal">
            <h2>Infos Pratiques</h2>
            <div className="divider-container">
              <img
                src={assetUrl('resources/divider1.webp')}
                alt=""
                width={110}
                height={23}
                loading="lazy"
                decoding="async"
                className="divider-deco"
              />
              <img
                src={assetUrl('resources/divider2.webp')}
                alt=""
                width={110}
                height={35}
                loading="lazy"
                decoding="async"
                className="divider-deco"
              />
            </div>
            <p>Tout ce que vous devez savoir sur notre grand jour</p>
          </div>

          <div className="details-grid">
            <div className="detail-card reveal reveal-delay-1">
              <img
                src={assetUrl('resources/corner2.webp')}
                alt=""
                width={60}
                height={60}
                loading="lazy"
                decoding="async"
                className="corner-deco corner-tl"
              />
              <div>
                <h3>Quand</h3>
                <p>
                  <strong>Samedi 22 mai 2027</strong>
                </p>
                <p>Début de la cérémonie à 15h</p>
                <p>Prévoyez votre arrivée vers 14h30 afin d'avoir le temps de vous installer.</p>
              </div>
              <img
                src={assetUrl('resources/corner3.webp')}
                alt=""
                width={60}
                height={60}
                loading="lazy"
                decoding="async"
                className="corner-deco corner-br"
              />
            </div>

            <div className="detail-card reveal reveal-delay-2">
              <img
                src={assetUrl('resources/corner2.webp')}
                alt=""
                width={60}
                height={60}
                loading="lazy"
                decoding="async"
                className="corner-deco corner-tl"
              />
              <div>
                <h3>Où</h3>
                <p>
                  <strong>Domaine du Moulin de Jeanne</strong>
                </p>
                <p>Chemin du Moulin de Nilly</p>
                <p>39570 Courlaoux, France</p>
              </div>
              <a
                href="https://maps.google.com/?q=Domaine+du+Moulin+de+Jeanne,+Chemin+du+Moulin+de+Nilly,+39570+Courlaoux"
                target="_blank"
                rel="noopener noreferrer"
                className="map-button"
              >
                📍 Voir sur Google Maps
              </a>
              <img
                src={assetUrl('resources/corner3.webp')}
                alt=""
                width={60}
                height={60}
                loading="lazy"
                decoding="async"
                className="corner-deco corner-br"
              />
            </div>

            <div className="detail-card reveal reveal-delay-3">
              <img
                src={assetUrl('resources/corner2.webp')}
                alt=""
                width={60}
                height={60}
                loading="lazy"
                decoding="async"
                className="corner-deco corner-tl"
              />
              <div>
                <h3>Accès et parking</h3>
                <p>Le domaine n'est accessible qu'en voiture.</p>
                <p>Un parking est disponible sur place à gauche de l'entrée.</p>
              </div>
              <img
                src={assetUrl('resources/corner3.webp')}
                alt=""
                width={60}
                height={60}
                loading="lazy"
                decoding="async"
                className="corner-deco corner-br"
              />
            </div>

            <div className="detail-card reveal reveal-delay-4">
              <img
                src={assetUrl('resources/corner2.webp')}
                alt=""
                width={60}
                height={60}
                loading="lazy"
                decoding="async"
                className="corner-deco corner-tl"
              />
              <div>
                <h3>Chambres</h3>
                <p>Pour les invités disposant d&apos;une chambre sur place :</p>
                <p>
                  Elles sont disponibles dès le{' '}
                  <strong>vendredi 21 mai à 19h00</strong>, vous pouvez en profiter pour visiter la région le jour d'avant, ou simplement venir en avance le jour J afin de vous préparer.
                </p>
                <p>Le domaine ne propose pas de restauration sur place.</p>
              </div>
              <img
                src={assetUrl('resources/corner3.webp')}
                alt=""
                width={60}
                height={60}
                loading="lazy"
                decoding="async"
                className="corner-deco corner-br"
              />
            </div>
          </div>

          <div className="info-box reveal reveal-zoom">
            <img
              src={assetUrl('resources/corner2.webp')}
              alt=""
              width={60}
              height={60}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-tl"
            />
            <img
              src={assetUrl('resources/corner1.webp')}
              alt=""
              width={60}
              height={60}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-tr"
            />

            <div className="info-list">
              <div className="info-item">
                <div className="info-icon">👔</div>
                <div className="info-text">
                  <h4>Dress code : Tenue de fête</h4>
                  <p>
                    Sortez vos plus belles robes, chemises et tenues élégantes pour
                    célébrer avec nous !
                  </p>
                  <p style={{ marginTop: '6px', fontSize: '0.88rem', color: '#666' }}>
                    <em>Note pratique :</em> La cérémonie se déroule sur l&apos;herbe et
                    les allées sont en graviers/pierres. Évitez les talons aiguilles et
                    privilégiez les talons larges, compensés ou chaussures plates.
                  </p>
                </div>
              </div>

              <div className="info-item">
                <div className="info-icon">🎤</div>
                <div className="info-text">
                  <h4>Animations &amp; Discours</h4>
                  <p>
                    Vous souhaitez préparer une surprise ou un mot doux ? Contactez nos
                    témoins :
                    <br />
                    <strong>Charlotte •</strong>{' '}
                    <a href="tel:+41787420827">+41 78742 08 27</a>
                    <br />
                    <strong>Tanguy •</strong>{' '}
                    <a href="tel:+33600000000">+33 6 09 44 13 69</a>
                  </p>
                </div>
              </div>

              <div className="info-item">
                <div className="info-icon">🍽️</div>
                <div className="info-text">
                  <h4>Allergies &amp; Régimes</h4>
                  <p>
                    Des intolérances ou un régime particulier ? Signalez-le nous au plus
                    vite afin d&apos;adapter le menu du traiteur.
                  </p>
                </div>
              </div>

              <div className="info-item">
                <div className="info-icon">💌</div>
                <div className="info-text">
                  <h4>Nous Contacter</h4>
                  <p>
                    <strong>Email •</strong>{' '}
                    <a href="mailto:loic.jeanne.vdb@gmail.com">
                      loic.jeanne.vdb@gmail.com
                    </a>
                    <br />
                    <strong>Jeanne •</strong>{' '}
                    <a href="tel:+41787150387">+41 78 715 03 87</a>
                    <br />
                    <strong>Loïc •</strong>{' '}
                    <a href="tel:+41782096575">+41 78 209 65 75</a>
                  </p>
                </div>
              </div>
            </div>

            <img
              src={assetUrl('resources/corner4.webp')}
              alt=""
              width={60}
              height={60}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-bl"
            />
            <img
              src={assetUrl('resources/corner3.webp')}
              alt=""
              width={60}
              height={60}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-br"
            />
          </div>
        </div>
      </section>

      {/* Section Programme */}
      <section id="timeline" className="wedding-section">
        <div className="container">
          <div className="section-header reveal">
            <h2>Programme de la Journée</h2>
            <div className="divider-container">
              <img
                src={assetUrl('resources/divider1.webp')}
                alt=""
                width={110}
                height={23}
                loading="lazy"
                decoding="async"
                className="divider-deco"
              />
              <img
                src={assetUrl('resources/divider2.webp')}
                alt=""
                width={110}
                height={35}
                loading="lazy"
                decoding="async"
                className="divider-deco"
              />
            </div>
            <p>Découvrez le déroulement de ce jour spécial</p>
          </div>

          <div className="timeline">
            <div className="timeline-item reveal reveal-left">
              <div className="timeline-dot" />
              <div className="timeline-content">
                <div className="timeline-time">14h30</div>
                <div className="timeline-title">Arrivée des invités</div>
                <div className="timeline-desc">
                  Le temps de se retrouver avant la cérémonie.
                </div>
              </div>
            </div>

            <div className="timeline-item reveal reveal-right">
              <div className="timeline-dot" />
              <div className="timeline-content">
                <div className="timeline-time">15h00</div>
                <div className="timeline-title">La cérémonie</div>
                <div className="timeline-desc">Discours et échange des vœux</div>
              </div>
            </div>

            <div className="timeline-item reveal reveal-left">
              <div className="timeline-dot" />
              <div className="timeline-content">
                <div className="timeline-time">16h00</div>
                <div className="timeline-title">Cocktail &amp; Photos</div>
                <div className="timeline-desc">
                  Canapés, musique et séances photos en famille
                </div>
              </div>
            </div>

            <div className="timeline-item reveal reveal-right">
              <div className="timeline-dot" />
              <div className="timeline-content">
                <div className="timeline-time">19h00</div>
                <div className="timeline-title">Dîner &amp; Discours</div>
                <div className="timeline-desc">
                  Souper en trois plats, parsemé d&apos;animation et de discours
                </div>
              </div>
            </div>

            <div className="timeline-item reveal reveal-left">
              <div className="timeline-dot" />
              <div className="timeline-content">
                <div className="timeline-time">22h00 – Minuit</div>
                <div className="timeline-title">Soirée</div>
                <div className="timeline-desc">
                  Danse et festivités
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section Liste de mariage */}
      <section
        id="liste-mariage"
        className="wedding-section"
        aria-labelledby="wedding-list-title"
      >
        <div className="container">
          <div className="section-header reveal">
            <h2 id="wedding-list-title">Notre liste de mariage</h2>
            <div className="divider-container">
              <img
                src={assetUrl('resources/divider1.webp')}
                alt=""
                width={110}
                height={23}
                loading="lazy"
                decoding="async"
                className="divider-deco"
              />
              <img
                src={assetUrl('resources/divider2.webp')}
                alt=""
                width={110}
                height={35}
                loading="lazy"
                decoding="async"
                className="divider-deco"
              />
            </div>
            <p>Votre présence est notre plus beau cadeau</p>
          </div>

          <div className="photos-box wedding-gift reveal reveal-zoom">
            <img
              src={assetUrl('resources/corner2.webp')}
              alt=""
              width={95}
              height={95}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-tl"
            />
            <img
              src={assetUrl('resources/corner1.webp')}
              alt=""
              width={95}
              height={95}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-tr"
            />
            <p>
              Votre présence à nos côtés est déjà un merveilleux cadeau. Si vous souhaitez
              malgré tout nous gâter, voici quelques suggestions qui nous
              tiennent à cœur :
            </p>

            <ul className="gift-ideas-list">
              <li>
                <strong>Contribution au voyage de noces</strong>{' '}
                — une excursion, un restaurant ou une activité
              </li>
              <li>
                <strong>Contribution à l&apos;événement</strong> — pour participer à cette
                belle journée
              </li>
              <li>
                <strong>Un moment à partager</strong> — un restaurant, une sortie ou une
                attention libre
              </li>
            </ul>

            <p>
              Vous pourrez glisser un petit mot et/ou une enveloppe dans la boîte prévue le
              jour du mariage, ou{' '}
              <a href="#infos-pratiques">nous contacter directement</a> si vous souhaitez
              recevoir nos coordonnées.
            </p>

            <p className="gift-thanks">
              Merci de tout cœur pour votre présence et vos attentions. ♡
            </p>
            <img
              src={assetUrl('resources/corner4.webp')}
              alt=""
              width={95}
              height={95}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-bl"
            />
            <img
              src={assetUrl('resources/corner3.webp')}
              alt=""
              width={95}
              height={95}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-br"
            />
          </div>
        </div>
      </section>

      {/* Section Photos */}
      <section id="photos" className="wedding-section">
        <div className="container">
          <div className="section-header reveal" style={{ marginBottom: '20px' }}>
            <h2>Photos</h2>
            <div className="divider-container">
              <img
                src={assetUrl('resources/divider1.webp')}
                alt=""
                width={110}
                height={23}
                loading="lazy"
                decoding="async"
                className="divider-deco"
              />
              <img
                src={assetUrl('resources/divider2.webp')}
                alt=""
                width={110}
                height={35}
                loading="lazy"
                decoding="async"
                className="divider-deco"
              />
            </div>
            <p>Aidez-nous à immortaliser ce moment !</p>
          </div>

          <div className="photos-box reveal reveal-zoom">
            <img
              src={assetUrl('resources/corner2.webp')}
              alt=""
              width={95}
              height={95}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-tl"
            />
            <img
              src={assetUrl('resources/corner1.webp')}
              alt=""
              width={95}
              height={95}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-tr"
            />

            <h3>Album photo partagé</h3>
            <p>
              Nous aimerions voir cette journée à travers vos yeux. Cliquez sur le lien
              ci-dessous pour voir les photos ou ajouter vos propres clichés directement sur
              notre album Google Photos partagé.
            </p>

            <div className="hanger-display">
              <div className="hanging-lines-container">
                <div className="hanging-line reveal reveal-delay-1">
                  <div
                    className="polaroid-hanging"
                    style={{ transform: 'rotate(-3deg)' }}
                  >
                    <div className="wooden-clip" />
                    <img
                      src={assetUrl('resources/20240523_120405.webp')}
                      alt="Les Vœux"
                      width={174}
                      height={170}
                      loading="lazy"
                      decoding="async"
                    />
                    <p>Les Vœux</p>
                  </div>
                </div>

                <div className="hanging-line reveal reveal-delay-2">
                  <div
                    className="polaroid-hanging"
                    style={{ transform: 'rotate(2deg)', marginTop: '40px' }}
                  >
                    <div className="wooden-clip" />
                    <img
                      src={assetUrl('resources/MariageLenaAntoine338.webp')}
                      alt="Cocktail"
                      width={174}
                      height={170}
                      loading="lazy"
                      decoding="async"
                    />
                    <p>Le Cocktail</p>
                  </div>
                </div>

                <div className="hanging-line reveal reveal-delay-3">
                  <div
                    className="polaroid-hanging"
                    style={{ transform: 'rotate(-2deg)' }}
                  >
                    <div className="wooden-clip" />
                    <img
                      src={assetUrl('resources/20240729_195009.webp')}
                      alt="Première Danse"
                      width={174}
                      height={170}
                      loading="lazy"
                      decoding="async"
                    />
                    <p>Première Danse</p>
                  </div>
                </div>
              </div>
            </div>

            <a
              href="https://photos.app.goo.gl/MvfX2KWTG11Ww4oi6"
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
              style={{ marginTop: '20px' }}
            >
              📸 Ouvrir l&apos;album partagé Google Photos
            </a>

            <img
              src={assetUrl('resources/corner4.webp')}
              alt=""
              width={95}
              height={95}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-bl"
            />
            <img
              src={assetUrl('resources/corner3.webp')}
              alt=""
              width={95}
              height={95}
              loading="lazy"
              decoding="async"
              className="corner-deco corner-br"
            />
          </div>
        </div>
      </section>

      {/* Section Voyage de noces (Stage 2) */}
      <HoneymoonSection
        shouldLoad={loadStage >= 2}
        onRequestLoad={requestHoneymoonLoad}
        onReady={handleHoneymoonReady}
      />

      {/* Pied de page */}
      <footer>
        <div className="container">
          <p style={{ fontSize: '0.75rem', marginTop: '15px', opacity: 0.7 }}>
            © 2026 Jeanne Fleury - Loïc Vandenberghe
          </p>
        </div>
      </footer>
    </>
  );
}

export default App;
