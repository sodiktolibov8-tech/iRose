import { useRef } from "react";
import { Link } from "react-router-dom";
import { animeHover } from "@/shared/lib/useAnime";
import { animate } from "animejs";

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

  const onEnter = (): void => {
    if (ref.current) animeHover(ref.current, true);
  };
  const onLeave = (): void => {
    if (ref.current) animeHover(ref.current, false);
  };
  const onImgEnter = (e: React.MouseEvent<HTMLImageElement>): void => {
    animate(e.currentTarget, {
      scale: 1.08,
      duration: 400,
      ease: "outQuad",
    });
  };
  const onImgLeave = (e: React.MouseEvent<HTMLImageElement>): void => {
    animate(e.currentTarget, {
      scale: 1,
      duration: 400,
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
          alt={name}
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
            {name}
          </Link>
        </h3>
        <div className="price">{price} ₽</div>
      </div>
    </article>
  );
}
