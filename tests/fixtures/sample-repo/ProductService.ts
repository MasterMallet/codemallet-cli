// Example: Well-structured code with low complexity

interface Product {
	id: string;
	name: string;
	price: number;
}

/**
 * This class has LOW complexity (2-3 per method)
 * Follows Single Responsibility Principle
 */
export class ProductService {
	/**
	 * Get product by ID
	 * Complexity: 2 (1 base + 1 if)
	 */
	async getProduct(id: string): Promise<Product | null> {
		if (!id) {
			return null;
		}

		return this.repository.findById(id);
	}

	/**
	 * Create new product
	 * Complexity: 3 (1 base + 2 ifs)
	 */
	async createProduct(data: Partial<Product>): Promise<Product> {
		if (!data.name) {
			throw new Error("Name is required");
		}

		if (!data.price || data.price < 0) {
			throw new Error("Valid price is required");
		}

		return this.repository.create(data);
	}

	/**
	 * Calculate discount
	 * Complexity: 3 (1 base + 2 ifs)
	 */
	calculateDiscount(price: number, quantity: number): number {
		if (quantity >= 10) {
			return price * 0.2; // 20% off
		}

		if (quantity >= 5) {
			return price * 0.1; // 10% off
		}

		return 0;
	}

	private repository = {
		findById: async (id: string) => null as Product | null,
		create: async (data: Partial<Product>) => ({}) as Product,
	};
}
