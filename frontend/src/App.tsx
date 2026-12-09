import "./App.css";
import { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { AppProvider } from "./Context/Context";

import AddProduct from "./components/AddProduct";
import Admin from "./components/Admin";
import Cart from "./components/Cart";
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
        <Navbar onSelectCategory={handleCategorySelect} />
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
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
