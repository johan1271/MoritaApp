# MoritaApp - Inventory & Sales Management

A modern web application built with Angular 20 and Firebase for managing inventory and sales.

## Features

### Authentication Module
- User registration with email and password
- User login
- Protected routes with authentication guards
- User profile display

### Inventory Management
- View all products in a table
- Add new products with details (name, category, price, stock, description, image)
- Edit existing products
- Delete products
- Low stock warnings
- Real-time updates

### Sales Management
- Create new sales
- Select products from inventory
- Automatic stock reduction
- Customer information
- Sales history
- Total sales tracking
- Sales analytics

## Tech Stack

- **Frontend**: Angular 20 (Standalone Components with Signals)
- **Backend**: Firebase
  - Authentication: Firebase Auth
  - Database: Cloud Firestore
- **Styling**: SCSS
- **Language**: TypeScript/English

## Project Structure

```
src/
├── app/
│   ├── core/
│   │   ├── guards/
│   │   │   └── auth.guard.ts
│   │   ├── models/
│   │   │   └── index.ts
│   │   └── services/
│   │       ├── auth.service.ts
│   │       ├── inventory.service.ts
│   │       └── sales.service.ts
│   ├── features/
│   │   ├── auth/
│   │   │   ├── login.component.ts
│   │   │   └── register.component.ts
│   │   ├── inventory/
│   │   │   └── inventory.component.ts
│   │   └── sales/
│   │       └── sales.component.ts
│   ├── shared/
│   │   └── components/
│   │       └── navbar.component.ts
│   ├── app.component.ts
│   ├── app.config.ts
│   └── app.routes.ts
└── environments/
    ├── environment.ts
    └── environment.prod.ts
```

## Setup Instructions

### Prerequisites

- Node.js (v20.19.0 or higher recommended, v20.17.0 minimum with warnings)
- npm (v10.8.2 or higher)
- Angular CLI (`npm install -g @angular/cli`)
- Firebase account

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd MoritaApp
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Firebase**

   Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)

   Enable the following services:
   - Authentication (Email/Password provider)
   - Cloud Firestore

   Update the Firebase configuration in `src/environments/environment.ts` and `src/environments/environment.prod.ts`:

   ```typescript
   export const environment = {
     production: false, // true for prod
     firebase: {
       apiKey: "YOUR_API_KEY",
       authDomain: "YOUR_AUTH_DOMAIN",
       projectId: "YOUR_PROJECT_ID",
       storageBucket: "YOUR_STORAGE_BUCKET",
       messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
       appId: "YOUR_APP_ID"
     }
   };
   ```

4. **Set Firebase Security Rules**

   In Firebase Console, set Firestore rules:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /products/{productId} {
         allow read: if request.auth != null;
         allow write: if request.auth != null;
       }
       match /sales/{saleId} {
         allow read: if request.auth != null;
         allow write: if request.auth != null;
       }
     }
   }
   ```

### Running the Application

1. **Development Server**
   ```bash
   ng serve
   ```
   Navigate to `http://localhost:4200/`

2. **Build for Production**
   ```bash
   ng build --configuration production
   ```
   Build artifacts will be in the `dist/` directory

## Usage

### First Steps

1. **Register** a new account
2. **Login** with your credentials
3. Navigate to **Inventory** to add products
4. Navigate to **Sales** to record sales

### Managing Inventory

- Click "Add Product" to create a new product
- Fill in all required fields: name, category, description, price, and stock
- Products with stock < 10 will show in red
- Edit or delete products using the action buttons

### Recording Sales

- Click "New Sale" in the Sales section
- Select a product from the dropdown
- Enter the quantity (cannot exceed available stock)
- Optionally add customer name
- Click "Complete Sale" to record the transaction
- Stock will automatically update

## Development Notes

### Angular 20 Features Used

- **Standalone Components**: No NgModules required
- **Signals**: For reactive state management
- **New Control Flow**: Using `@if`, `@for`, `@empty`
- **inject() Function**: For dependency injection
- **Functional Guards**: Using `CanActivateFn`

### Known Issues

- Node.js version warnings: Angular 20 recommends Node v20.19+ or v22.12+, but works with v20.17.0 with warnings
- Build configuration uses browser builder for compatibility

## Firebase Collections

### products
```typescript
{
  id: string (auto-generated)
  name: string
  description: string
  price: number
  stock: number
  category: string
  imageUrl?: string
  createdAt: Timestamp
  updatedAt: Timestamp
}
```

### sales
```typescript
{
  id: string (auto-generated)
  productId: string
  productName: string
  quantity: number
  unitPrice: number
  totalPrice: number
  customerId?: string
  customerName?: string
  saleDate: Timestamp
  userId: string
}
```

## Scripts

- `npm start` - Run development server
- `npm run build` - Build for production
- `npm test` - Run unit tests
- `npm run watch` - Build in watch mode

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is open source and available under the MIT License.
