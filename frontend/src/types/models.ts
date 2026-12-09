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
  sellerUsername?: string | null;
}

export interface CartItem extends ProductItem {
  quantity: number;
}

export interface UserSummary {
  id: number;
  username: string;
  role: string;
  active: boolean;
}

export interface AnalyticsSummary {
  productCount: number;
  totalStock: number;
  avgPrice: number;
}

export interface UserProfile {
  username: string;
  role: string;
  credit: number;
}

export interface PurchasedItem {
  id: number;
  orderId: number | null;
  productId: number;
  productName: string;
  brand: string;
  category: string;
  price: number;
  licenseKey: string;
  purchasedAt: string;
  imageUrl?: string | null;
  sellerUsername?: string | null;
}

export interface CheckoutResponse {
  orderId: number;
  totalAmount: number;
  status: string;
  remainingCredit: number;
  items: PurchasedItem[];
}

export interface SellerOrderItem {
  orderItemId: number;
  orderId: number;
  orderStatus: string;
  buyerUsername: string;
  productId: number;
  productName: string;
  unitPrice: number;
  licenseKey: string;
  createdAt: string;
}
