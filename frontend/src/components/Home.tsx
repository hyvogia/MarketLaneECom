import { useContext, useEffect, useMemo, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import API from "../axios";
import AppContext from "../Context/Context";
import unplugged from "../assets/unplugged.png";
import AddedToCartModal from "./AddedToCartModal";
import type { ProductItem } from "../types/models";

interface HomeProps {
  selectedCategory: string;
}

function formatPrice(value: number): string {
  const number = Number(value);
  if (Number.isNaN(number)) return `$${value}`;
  return number.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function Home({ selectedCategory }: HomeProps) {
  const { data, isError, cart, ownedProductIds, addToCart, refreshData } = useContext(AppContext);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [isDataFetched, setIsDataFetched] = useState(false);
  const [showAddedModal, setShowAddedModal] = useState(false);
  const [addedProduct, setAddedProduct] = useState<ProductItem | null>(null);

  useEffect(
    function () {
      if (!isDataFetched) {
        void refreshData();
        setIsDataFetched(true);
      }
    },
    [isDataFetched, refreshData]
  );

  useEffect(
    function () {
      const createdUrls: string[] = [];

      async function loadProductImages() {
        if (!data || data.length === 0) {
          setProducts([]);
          return;
        }

        const updatedProducts = await Promise.all(
          data.map(async function (product) {
            try {
              const response = await API.get<Blob>(`/product/${product.id}/image`, { responseType: "blob" });
              const imageUrl = URL.createObjectURL(response.data);
              createdUrls.push(imageUrl);
              return { ...product, imageUrl };
            } catch (error) {
              console.error("Error fetching product image:", product.id, error);
              return { ...product, imageUrl: unplugged };
            }
          })
        );

        setProducts(updatedProducts);
      }

      void loadProductImages();

      return function () {
        createdUrls.forEach(function (url) {
          if (url.startsWith("blob:")) URL.revokeObjectURL(url);
        });
      };
    },
    [data]
  );

  const filteredProducts = useMemo(
    function () {
      if (!selectedCategory) return products;
      return products.filter(function (p) {
        return p.category === selectedCategory;
      });
    },
    [products, selectedCategory]
  );

  function closeModal() {
    setShowAddedModal(false);
  }

  if (isError) {
    return (
      <div className="page">
        <div className="container py-5">
          <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
            <div className="text-center">
              <img src={unplugged} alt="Error" style={{ width: 120, height: 120, opacity: 0.9 }} />
              <div className="mt-3 text-muted">Something went wrong loading products.</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  let subtitleText = "Browse everything";
  if (selectedCategory) {
    subtitleText = `Category: ${selectedCategory}`;
  }

  let countSuffix = "s";
  if (filteredProducts.length === 1) {
    countSuffix = "";
  }

  let productGrid;
  if (filteredProducts.length === 0) {
    productGrid = (
      <div className="text-center py-5">
        <div className="fw-bold" style={{ fontSize: "1.05rem" }}>No Products Available</div>
        <div className="text-muted mt-2">Try a different category.</div>
      </div>
    );
  } else {
    productGrid = (
      <div className="row g-4">
        {filteredProducts.map(function (product) {
          const { id, brand, name, price, productAvailable, imageUrl, category } = product;
          const isOwned = ownedProductIds.includes(id);
          const isInCart = cart.some(function (item) {
            return item.id === id;
          });

          let categoryLabel = "General";
          if (category) {
            categoryLabel = category;
          }

          let statusChip = <span />;
          if (isOwned) {
            statusChip = <span className="chip chip-warn">Owned</span>;
          } else if (!productAvailable) {
            statusChip = <span className="chip chip-warn">Unavailable</span>;
          }

          let outOfStockOverlay = null;
          if (!productAvailable && !isOwned) {
            outOfStockOverlay = <div className="oos">OUT OF STOCK</div>;
          }

          let buttonLabel = "Add to cart";
          let buttonDisabled = false;
          let buttonClass = "btn btn-primary btn-sm btn-pill btn-chopsic";
          if (isOwned) {
            buttonLabel = "Owned";
            buttonDisabled = true;
            buttonClass = "btn btn-success btn-sm btn-pill btn-chopsic";
          } else if (isInCart) {
            buttonLabel = "In cart";
            buttonDisabled = true;
          } else if (!productAvailable) {
            buttonLabel = "Out of stock";
            buttonDisabled = true;
          }

          function handleAdd(e: MouseEvent<HTMLButtonElement>) {
            e.preventDefault();
            e.stopPropagation();
            addToCart(product);
            setAddedProduct(product);
            setShowAddedModal(true);
          }

          return (
            <div className="col-12 col-sm-6 col-md-4 col-lg-3" key={id}>
              <div className="product-card h-100">
                <Link to={`/product/${id}`} className="product-link">
                  <div className="product-media">
                    <div className="product-chips">
                      <span className="chip">{categoryLabel}</span>
                      {statusChip}
                    </div>
                    <img src={imageUrl || unplugged} alt={name} />
                    {outOfStockOverlay}
                  </div>
                  <div className="p-3 d-flex flex-column" style={{ minHeight: 150 }}>
                    <div>
                      <h6 className="product-title">{name}</h6>
                      <p className="product-brand">{brand}</p>
                    </div>
                    <div className="mt-auto d-flex justify-content-between align-items-center pt-2">
                      <div className="price">{formatPrice(price)}</div>
                      <button className={buttonClass} onClick={handleAdd} disabled={buttonDisabled} aria-label={buttonLabel}>{buttonLabel}</button>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container py-3">
        <div className="d-flex align-items-end justify-content-between mb-3">
          <div>
            <h4 className="mb-1 fw-bold">Products</h4>
            <div className="text-muted" style={{ fontSize: ".9rem" }}>{subtitleText}</div>
          </div>
          <div className="text-muted" style={{ fontSize: ".9rem" }}>{filteredProducts.length} item{countSuffix}</div>
        </div>
        {productGrid}
      </div>
      <AddedToCartModal show={showAddedModal} product={addedProduct} onClose={closeModal} />
    </div>
  );
}

export default Home;
