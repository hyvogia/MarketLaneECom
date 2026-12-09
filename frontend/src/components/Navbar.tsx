import { useContext, useEffect, useState, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../axios";
import AppContext from "../Context/Context";
import type { ProductItem } from "../types/models";

interface NavbarProps {
  onSelectCategory: (category: string) => void;
}

function getInitialTheme() {
  return localStorage.getItem("theme") || "light-theme";
}

function Navbar({ onSelectCategory }: NavbarProps) {
  const [theme] = useState(getInitialTheme);
  const [input, setInput] = useState("");
  const [searchResults, setSearchResults] = useState<ProductItem[]>([]);
  const [noResults, setNoResults] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const { credit, refreshData, clearCart } = useContext(AppContext);
  const navigate = useNavigate();

  const [username, setUsername] = useState(localStorage.getItem("username") || "");
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(localStorage.getItem("token")));
  const [role, setRole] = useState(localStorage.getItem("role") || "");

  useEffect(function () {
    function onStorageOrAuthChanged() {
      setIsAuthenticated(Boolean(localStorage.getItem("token")));
      setUsername(localStorage.getItem("username") || "");
      setRole(localStorage.getItem("role") || "");
    }

    window.addEventListener("storage", onStorageOrAuthChanged);
    window.addEventListener("authChanged", onStorageOrAuthChanged);

    void (async function () {
      try {
        const response = await API.get<ProductItem[]>("/products");
        setSearchResults(response.data || []);
      } catch (err) {
        console.error("Error fetching products for search:", err);
      }
    })();

    return function () {
      window.removeEventListener("storage", onStorageOrAuthChanged);
      window.removeEventListener("authChanged", onStorageOrAuthChanged);
    };
  }, []);

  async function handleChange(value: string) {
    setInput(value);

    if (value.length >= 1) {
      setShowSearchResults(true);
      try {
        const response = await API.get<ProductItem[]>(`/products/search?keyword=${encodeURIComponent(value)}`);
        const items = response.data || [];
        setSearchResults(items);
        setNoResults(items.length === 0);
      } catch (err) {
        console.error("Error searching products:", err);
      }
    } else {
      setShowSearchResults(false);
      setSearchResults([]);
      setNoResults(false);
    }
  }

  function handleSearchInput(e: ChangeEvent<HTMLInputElement>) {
    void handleChange(e.target.value);
  }

  function handleCategorySelect(category: string) {
    onSelectCategory(category);
    try {
      void refreshData(category);
    } catch (err) {
      console.error("Error refreshing data by category:", err);
    }
    navigate("/");
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("role");

    setIsAuthenticated(false);
    setUsername("");
    setRole("");
    clearCart();

    window.dispatchEvent(new Event("authChanged"));
    void refreshData();
    navigate("/");
  }

  useEffect(
    function () {
      document.body.className = theme;
    },
    [theme]
  );

  const categories = ["RPG", "Action", "Indie", "Strategy", "Simulation", "Adventure"];

  let sellerNavItems = null;
  if (role === "ROLE_SELLER" || role === "ROLE_ADMIN") {
    sellerNavItems = (
      <>
        <li className="nav-item"><Link className="nav-link" to="/add_product">Add Product</Link></li>
        <li className="nav-item"><Link className="nav-link" to="/seller">Seller</Link></li>
      </>
    );
  }

  let adminNavItems = null;
  let adminAccountLink = null;
  if (role === "ROLE_ADMIN") {
    adminNavItems = <li className="nav-item"><Link className="nav-link" to="/admin">Admin</Link></li>;
    adminAccountLink = (
      <Link className="nav-link d-flex align-items-center text-nowrap flex-shrink-0" to="/admin">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="me-1 flex-shrink-0" aria-hidden="true"><path d="M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7z" /></svg>
        Admin
      </Link>
    );
  }

  let creditBadge = null;
  if (isAuthenticated && credit !== null) {
    creditBadge = <span className="badge bg-success-subtle text-success border border-success-subtle text-nowrap flex-shrink-0">${credit.toFixed(2)}</span>;
  }

  let authSection;
  if (isAuthenticated) {
    authSection = (
      <>
        {creditBadge}
        <span className="nav-link d-flex align-items-center text-nowrap flex-shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="me-1 flex-shrink-0" aria-hidden="true"><circle cx="12" cy="8" r="3" /><path d="M6 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /></svg>
          {username}
        </span>
        {adminAccountLink}
        <button className="btn btn-link nav-link d-flex align-items-center text-nowrap flex-shrink-0" onClick={handleLogout}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="me-1 flex-shrink-0" aria-hidden="true"><rect x="3" y="7" width="13" height="10" rx="2" ry="2" /><path d="M16 12h6" /><path d="M19 9l3 3-3 3" /></svg>
          Logout
        </button>
      </>
    );
  } else {
    authSection = (
      <>
        <Link className="nav-link d-flex align-items-center text-nowrap flex-shrink-0" to="/login">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="me-1 flex-shrink-0" aria-hidden="true"><circle cx="12" cy="8" r="3" /><path d="M6 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /></svg>
          Login
        </Link>
        <Link className="nav-link d-flex align-items-center text-nowrap flex-shrink-0" to="/signup">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="me-1 flex-shrink-0" aria-hidden="true"><circle cx="12" cy="8" r="3" /><path d="M6 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M19 8v6" /><path d="M22 11h-6" /></svg>
          <span>Sign up</span>
        </Link>
      </>
    );
  }

  let searchDropdown = null;
  if (showSearchResults) {
    let searchContent = null;
    if (searchResults.length > 0) {
      searchContent = searchResults.map(function (result) {
        return (
          <li key={result.id} className="list-group-item">
            <Link to={`/product/${result.id}`} className="search-result-link" onClick={function () { setShowSearchResults(false); }}><span>{result.name}</span></Link>
          </li>
        );
      });
    } else if (noResults) {
      searchContent = <p className="no-results-message">No Product with such Name</p>;
    }

    searchDropdown = <ul className="list-group">{searchContent}</ul>;
  }

  return (
    <header>
      <nav className="navbar navbar-expand-lg fixed-top">
        <div className="container-fluid">
          <Link className="navbar-brand" to="/">MarketLane</Link>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarSupportedContent" aria-controls="navbarSupportedContent" aria-expanded="false" aria-label="Toggle navigation"><span className="navbar-toggler-icon"></span></button>
          <div className="collapse navbar-collapse" id="navbarSupportedContent">
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              <li className="nav-item"><Link className="nav-link active" aria-current="page" to="/">Home</Link></li>
              {sellerNavItems}
              {adminNavItems}
              <li className="nav-item dropdown">
                <a className="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Categories</a>
                <ul className="dropdown-menu">
                  <li><button className="dropdown-item" onClick={function () { handleCategorySelect(""); }}>All Categories</button></li>
                  {categories.map(function (category) {
                    return <li key={category}><button className="dropdown-item" onClick={function () { handleCategorySelect(category); }}>{category}</button></li>;
                  })}
                </ul>
              </li>
              <li className="nav-item position-relative ms-lg-2 d-flex align-items-center">
                <input className="form-control" type="search" placeholder="Search" aria-label="Search" value={input} onChange={handleSearchInput} />
                {searchDropdown}
              </li>
            </ul>
            <div className="d-flex align-items-center gap-3 cart">
              <Link to="/orders" className="nav-link text-dark d-flex align-items-center text-nowrap flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="me-1 flex-shrink-0" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8" /><path d="M8 12h8" /><path d="M8 16h5" /></svg>
                <span>Orders</span>
              </Link>
              <Link to="/cart" className="nav-link text-dark d-flex align-items-center text-nowrap flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="me-1 flex-shrink-0" aria-hidden="true"><path d="M6 6h15l-1.5 9h-11z" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg>
                <span>Cart</span>
              </Link>
              {authSection}
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
