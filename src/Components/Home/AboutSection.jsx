import {
  CelebrationOutlined,
  FavoriteBorderOutlined,
  GroupsOutlined,
  MusicNoteOutlined,
} from "@mui/icons-material";
import mataRaniImage from "../../assets/hero/mata-rani.png";

const highlights = [
  { Icon: CelebrationOutlined, label: "10 Days of Celebration" },
  { Icon: MusicNoteOutlined, label: "Live Musical Performances" },
  { Icon: GroupsOutlined, label: "Renowned Artists" },
  { Icon: FavoriteBorderOutlined, label: "Traditional Garba Nights" },
];

export default function AboutSection() {
  return (
    <section className="aboutSection" id="about" aria-labelledby="about-title">
      <div className="aboutSection__inner">
        <article className="aboutSection__card">
          <p className="aboutSection__eyebrow">About Rangsang Navratri</p>
          <h2 className="aboutSection__title" id="about-title">
            <span>Rangsang Navratri</span>
            <span className="aboutSection__year">2026</span>
          </h2>
          <p className="aboutSection__subtitle">
            Celebrating Culture, Tradition &amp; Togetherness
          </p>
          <p className="aboutSection__description">
            Rangsang Navratri brings the spirit of Gujarat&apos;s vibrant cultural
            heritage to life through unforgettable Garba celebrations, music,
            dance and entertainment.
          </p>
          <p className="aboutSection__description">
            Experience mesmerizing performances, renowned artists, traditional
            Garba nights and a seamless event experience. Join us in celebrating
            the colors, energy and traditions of Navratri 2026.
          </p>

          <ul className="aboutSection__highlights" aria-label="Festival highlights">
            {highlights.map(({ Icon, label }) => (
              <li className="aboutSection__badge" key={label}>
                <span className="aboutSection__badgeIcon">
                  <Icon aria-hidden="true" />
                </span>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </article>

        <div className="aboutSection__art" aria-hidden="true">
          <span className="aboutSection__ring" />
          <img
            className="aboutSection__image"
            src={mataRaniImage}
            alt=""
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}
