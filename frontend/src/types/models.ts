export interface ProductItem {
  id: number;
  name: string;
  description: string;
  brand: string;
  price: number;
  category: string;
  releaseDate: string | null;
  productAvailable: boolean;
  stockQuantity: number;
  imageName?: string | null;
  imageType?: string | null;
  imageData?: string | null;
  imageUrl?: string | null;
}

export interface CartItem extends ProductItem {
  quantity: number;
}

export interface UserSummary {
  id: number;
  username: string;
  role: string;
}

export interface AnalyticsSummary {
  productCount: number;
  totalStock: number;
  avgPrice: number;
}
