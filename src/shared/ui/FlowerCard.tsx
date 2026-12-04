import { useRef } from "react";
import { Link } from "react-router-dom";
import { animeHover } from "@/shared/lib/useAnime";
import { animate } from "animejs";
import { localizeSeedFlower, useI18n } from "@/shared/i18n";

interface FlowerCardProps {
  id: string;
  name: string;
  price: number;
  image: string;
  categoryName: string;
}

export function FlowerCard({
  id,
  name,
  price,
  image,
  categoryName,
}: FlowerCardProps): React.JSX.Element {
  const ref = useRef<HTMLElement>(null);
  const { lang } = useI18n();
  const displayName = localizeSeedFlower(id, { name, description: "", care: "" }, lang).name;

  const onEnter = (): void => {
    if (ref.current) animeHover(ref.current, true);
  };
  const onLeave = (): void => {
    if (ref.current) animeHover(ref.current, false);
  };
  const onImgEnter = (e: React.MouseEvent<HTMLImageElement>): void => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    animate(e.currentTarget, {
      scale: 1.14,
      duration: 520,
      ease: "outBack",
    });
  };
  const onImgLeave = (e: React.MouseEvent<HTMLImageElement>): void => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    animate(e.currentTarget, {
      scale: 1,
      duration: 360,
      ease: "outQuad",
    });
  };

  return (
    <article
      ref={ref}
      className="card"
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <Link to={`/flower/${id}`} className="img-wrap">
        <img
          src={image}
          alt={displayName}
          loading="lazy"
          onMouseEnter={onImgEnter}
          onMouseLeave={onImgLeave}
        />
      </Link>
      <div className="card-body">
        <span className="cat-tag">{categoryName}</span>
        <h3>
          <Link
            to={`/flower/${id}`}
            style={{ color: "inherit", textDecoration: "none" }}
          >
            {displayName}
          </Link>
        </h3>
        <div className="price">{price} ₽</div>
      </div>
    </article>
  );
}
