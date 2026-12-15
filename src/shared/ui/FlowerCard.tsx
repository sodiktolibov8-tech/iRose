import { Link } from "react-router-dom";
import { localizeSeedFlower, formatPrice, useI18n } from "@/shared/i18n";
import { InteractiveCard } from "@/shared/ui/InteractiveCard";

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
  const { lang } = useI18n();
  const displayName = localizeSeedFlower(
    id,
    { name, description: "", care: "" },
    lang,
  ).name;

  return (
    <InteractiveCard className="card">
      <Link to={`/flower/${id}`} className="img-wrap">
        <img
          src={image}
          alt={displayName}
          loading="lazy"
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
        <div className="price">{formatPrice(price, lang)}</div>
      </div>
    </InteractiveCard>
  );
}
