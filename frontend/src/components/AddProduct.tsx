import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import API from "../axios";

interface AddProductForm {
  name: string;
  brand: string;
  description: string;
  price: string;
  category: string;
  stockQuantity: string;
  releaseDate: string;
  productAvailable: boolean;
}

function parseError(data: unknown): string {
  if (!data) return "";
  if (typeof data === "string") {
    const line = data.split("\n")[0];
    const idx = line.indexOf(": ");
    if (idx !== -1) {
      return line.slice(idx + 2).trim();
    }
    return line.trim();
  }
  if (typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.message === "string" && record.message) return record.message;
    if (typeof record.error === "string" && record.error) return record.error;
    if (typeof record.detail === "string" && record.detail) return record.detail;
    if (typeof record.exception === "string" && record.exception) return record.exception;
    if (Array.isArray(data) && typeof (data[0] as { message?: unknown })?.message === "string") {
      return String((data[0] as { message: string }).message);
    }
    const firstStr = Object.values(record).find(function (v): v is string {
      return typeof v === "string";
    });
    if (firstStr) return firstStr;
    return "";
  }
  return String(data);
}

function AddProduct() {
  const [product, setProduct] = useState<AddProductForm>({
    name: "",
    brand: "",
    description: "",
    price: "",
    category: "",
    stockQuantity: "",
    releaseDate: "",
    productAvailable: false,
  });
  const [image, setImage] = useState<File | null>(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(
    function () {
      const role = localStorage.getItem("role");
      if (role !== "ROLE_SELLER" && role !== "ROLE_ADMIN") navigate("/");
    },
    [navigate]
  );

  function handleInputChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    setProduct(function (prev) {
      return { ...prev, [name]: value };
    });
    setError("");
  }

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    setImage(e.target.files?.[0] ?? null);
    setError("");
  }

  function handleAvailabilityChange(e: ChangeEvent<HTMLInputElement>) {
    setProduct({ ...product, productAvailable: e.target.checked });
  }

  async function submitHandler(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const formData = new FormData();
    if (image) {
      formData.append("imageFile", image);
    }
    formData.append("product", new Blob([JSON.stringify(product)], { type: "application/json" }));

    try {
      const response = await API.post("/product", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      console.log("Product added:", response.data);
      setError("");
      navigate("/");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: unknown; status?: number }; request?: unknown; message?: string };
      if (axiosErr.response) {
        setError(parseError(axiosErr.response.data) || `Server responded ${axiosErr.response.status}`);
      } else if (axiosErr.request) {
        setError("No response from server");
      } else {
        setError(axiosErr.message || "Error adding product");
      }
    }
  }

  let errorAlert = null;
  if (error) {
    errorAlert = (
      <div className="col-12">
        <div className="alert alert-danger" role="alert">{error}</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="center-container">
        <form className="row g-3 pt-5" onSubmit={function (e) { void submitHandler(e); }}>
          {errorAlert}
          <div className="col-md-6">
            <label className="form-label"><h6>Name</h6></label>
            <input type="text" className="form-control" placeholder="Product Name" onChange={handleInputChange} value={product.name} name="name" required />
          </div>
          <div className="col-md-6">
            <label className="form-label"><h6>Brand</h6></label>
            <input type="text" name="brand" className="form-control" placeholder="Enter your Brand" value={product.brand} onChange={handleInputChange} id="brand" />
          </div>
          <div className="col-12">
            <label className="form-label"><h6>Description</h6></label>
            <input type="text" className="form-control" placeholder="Add product description" value={product.description} name="description" onChange={handleInputChange} id="description" />
          </div>
          <div className="col-5">
            <label className="form-label"><h6>Price</h6></label>
            <input type="number" className="form-control" placeholder="Eg: 29.99" min="0" step="0.01" onChange={handleInputChange} value={product.price} name="price" id="price" required />
          </div>
          <div className="col-md-6">
            <label className="form-label"><h6>Category</h6></label>
            <select className="form-select" value={product.category} onChange={handleInputChange} name="category" id="category" required>
              <option value="">Select category</option>
              <option value="RPG">RPG</option>
              <option value="Action">Action</option>
              <option value="Indie">Indie</option>
              <option value="Strategy">Strategy</option>
              <option value="Simulation">Simulation</option>
              <option value="Adventure">Adventure</option>
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label"><h6>Stock Quantity</h6></label>
            <input type="number" className="form-control" placeholder="Stock Remaining" min="0" onChange={handleInputChange} value={product.stockQuantity} name="stockQuantity" id="stockQuantity" required />
          </div>
          <div className="col-md-4">
            <label className="form-label"><h6>Release Date</h6></label>
            <input type="date" className="form-control" value={product.releaseDate} name="releaseDate" onChange={handleInputChange} id="releaseDate" />
          </div>
          <div className="col-md-4">
            <label className="form-label"><h6>Image</h6></label>
            <input className="form-control" type="file" onChange={handleImageChange} />
          </div>
          <div className="col-12">
            <div className="form-check">
              <input className="form-check-input" type="checkbox" name="productAvailable" id="gridCheck" checked={product.productAvailable} onChange={handleAvailabilityChange} />
              <label className="form-check-label">Product Available</label>
            </div>
          </div>
          <div className="col-12">
            <button type="submit" className="btn btn-primary">Submit</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddProduct;
