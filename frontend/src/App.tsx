import "./App.css";
import { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { AppProvider } from "./Context/Context";

import AddProduct from "./components/AddProduct";
import Admin from "./components/Admin";
import Cart from "./components/Cart";
import Footer from "./components/Footer";
import Home from "./components/Home";
import Login from "./components/Login";
import Navbar from "./components/Navbar";
import Orders from "./components/Orders";
import Product from "./components/Product";
import Seller from "./components/Seller";
import Signup from "./components/Signup";
import UpdateProduct from "./components/UpdateProduct";

function App() {
  const [selectedCategory, setSelectedCategory] = useState("");

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category);
  };

  return (
    <AppProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <div className="app-shell">
          <Navbar onSelectCategory={handleCategorySelect} />
          <main className="app-main">
            <div className="main-circuit-bg" aria-hidden="true">
              <svg
                className="main-circuit-svg"
                viewBox="0 0 1440 900"
                preserveAspectRatio="xMidYMid slice"
              >
                <defs>
                  <linearGradient id="circuitWash" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
                    <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.06" />
                    <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.14" />
                  </linearGradient>
                  <filter id="circuitGlow" x="-10%" y="-10%" width="120%" height="120%">
                    <feGaussianBlur stdDeviation="2.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <rect width="1440" height="900" fill="url(#circuitWash)" />

                <g
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  filter="url(#circuitGlow)"
                >
                  {/* Top-left vertical channel with 45-degree chamfer */}
                  <polyline points="255,0 255,235 455,435 0,435" />
                  <polyline points="485,0 485,465 0,465" stroke="#7dd3fc" />

                  {/* Top-right vertical drop, diagonal flare, and inner angular step */}
                  <polyline points="800,0 800,465 1440,465" stroke="#7dd3fc" />
                  <polyline points="835,435 1225,55 1440,55" />
                  <polyline points="1440,335 1140,335 1045,435 1440,435" />

                  {/* Lower horizontal parallel tracks with angular notch */}
                  <line x1="0" y1="635" x2="1440" y2="635" stroke="#7dd3fc" />
                  <line x1="0" y1="705" x2="1440" y2="705" />
                  <polyline points="0,735 655,735 585,805 1440,805" stroke="#7dd3fc" />
                  <line x1="0" y1="860" x2="1440" y2="860" />
                </g>
              </svg>
            </div>
            <Routes>
              <Route path="/" element={<Home selectedCategory={selectedCategory} />} />
              <Route path="/add_product" element={<AddProduct />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/product" element={<Product />} />
              <Route path="/product/:id" element={<Product />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/seller" element={<Seller />} />
              <Route path="/product/update/:id" element={<UpdateProduct />} />
              <Route path="/admin" element={<Admin />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
