// Example: Fat Controller with high complexity

interface User {
	id: string;
	email: string;
	name: string;
	age: number;
	role: "admin" | "user" | "guest";
	permissions?: string[];
	createdAt: Date;
}

interface ValidationResult {
	valid: boolean;
	error?: string;
}

const validPermissions = ["read", "write", "delete", "admin"];

/**
 * This function has VERY HIGH complexity (20+)
 * It violates Single Responsibility Principle
 */
export class UserController {
	async handleUserRequest(
		action: string,
		user: User,
		requestData: any,
	): Promise<any> {
		// Validation logic (should be extracted)
		if (!user) {
			return { success: false, error: "User not found" };
		}

		if (!user.email) {
			return { success: false, error: "Email required" };
		}

		if (!user.email.includes("@") || !user.email.includes(".")) {
			return { success: false, error: "Invalid email" };
		}

		if (user.age < 18) {
			return { success: false, error: "Must be 18+" };
		}

		// Permission check (should be extracted)
		if (user.role === "admin" && !user.permissions) {
			return { success: false, error: "Admin needs permissions" };
		}

		if (user.permissions) {
			for (const perm of user.permissions) {
				if (!validPermissions.includes(perm)) {
					return { success: false, error: "Invalid permission" };
				}
			}
		}

		// Business logic (should be in service layer)
		if (action === "create") {
			if (!requestData.name || !requestData.email) {
				return { success: false, error: "Missing required fields" };
			}

			// Complex validation
			if (requestData.email.length > 100) {
				return { success: false, error: "Email too long" };
			}

			if (requestData.name.length < 2 || requestData.name.length > 50) {
				return { success: false, error: "Invalid name length" };
			}

			// Database logic (should be in repository)
			const existingUser = await this.findUserByEmail(requestData.email);
			if (existingUser) {
				if (existingUser.id !== user.id) {
					return { success: false, error: "Email already exists" };
				}
			}

			// More business logic
			const newUser = await this.createUser(requestData);

			// Email sending (should be in notification service)
			await this.sendWelcomeEmail(newUser.email);

			return { success: true, data: newUser };
		} else if (action === "update") {
			if (!requestData.id) {
				return { success: false, error: "ID required" };
			}

			const existingUser = await this.findUserById(requestData.id);
			if (!existingUser) {
				return { success: false, error: "User not found" };
			}

			// Permission check for update
			if (user.role !== "admin" && user.id !== existingUser.id) {
				return { success: false, error: "No permission to update" };
			}

			if (requestData.email && requestData.email !== existingUser.email) {
				const emailInUse = await this.findUserByEmail(requestData.email);
				if (emailInUse) {
					return { success: false, error: "Email in use" };
				}
			}

			const updated = await this.updateUser(existingUser.id, requestData);
			return { success: true, data: updated };
		} else if (action === "delete") {
			if (!requestData.id) {
				return { success: false, error: "ID required" };
			}

			if (user.role !== "admin") {
				return { success: false, error: "Only admins can delete" };
			}

			const userToDelete = await this.findUserById(requestData.id);
			if (!userToDelete) {
				return { success: false, error: "User not found" };
			}

			if (userToDelete.role === "admin") {
				const adminCount = await this.countAdmins();
				if (adminCount <= 1) {
					return { success: false, error: "Cannot delete last admin" };
				}
			}

			await this.deleteUser(userToDelete.id);
			return { success: true };
		} else if (action === "list") {
			let users;

			if (user.role === "admin") {
				users = await this.getAllUsers();
			} else {
				users = await this.getUsersByRole("user");
			}

			// Filtering
			if (requestData.search) {
				users = users.filter(
					(u) =>
						u.name.includes(requestData.search) ||
						u.email.includes(requestData.search),
				);
			}

			if (requestData.role) {
				users = users.filter((u) => u.role === requestData.role);
			}

			// Sorting
			if (requestData.sortBy === "name") {
				users.sort((a, b) => a.name.localeCompare(b.name));
			} else if (requestData.sortBy === "email") {
				users.sort((a, b) => a.email.localeCompare(b.email));
			} else if (requestData.sortBy === "createdAt") {
				users.sort(
					(a, b) =>
						new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
				);
			}

			// Pagination
			const page = requestData.page || 1;
			const limit = requestData.limit || 10;
			const start = (page - 1) * limit;
			const end = start + limit;

			return {
				success: true,
				data: users.slice(start, end),
				total: users.length,
				page,
				pages: Math.ceil(users.length / limit),
			};
		}

		return { success: false, error: "Unknown action" };
	}

	// Mock database methods
	private async findUserByEmail(email: string): Promise<User | null> {
		return null;
	}

	private async findUserById(id: string): Promise<User | null> {
		return null;
	}

	private async createUser(data: any): Promise<User> {
		return {} as User;
	}

	private async updateUser(id: string, data: any): Promise<User> {
		return {} as User;
	}

	private async deleteUser(id: string): Promise<void> {}

	private async getAllUsers(): Promise<User[]> {
		return [];
	}

	private async getUsersByRole(role: string): Promise<User[]> {
		return [];
	}

	private async countAdmins(): Promise<number> {
		return 0;
	}

	private async sendWelcomeEmail(email: string): Promise<void> {}
}
