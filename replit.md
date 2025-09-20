# Real-Time Chat Application

## Overview

This is a modern real-time chat application built with React, TypeScript, and Socket.IO. The application provides instant messaging capabilities with features like user presence indicators, typing notifications, and image sharing. It follows a dark-mode-first design approach inspired by modern messaging platforms like Discord and Slack, while maintaining a clean and accessible interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern React features
- **Build Tool**: Vite for fast development and optimized production builds
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management and caching
- **UI Framework**: Radix UI primitives with shadcn/ui components for accessible, customizable UI elements
- **Styling**: Tailwind CSS with custom design system extending base colors and spacing

### Backend Architecture  
- **Server**: Express.js with TypeScript running on Node.js
- **Real-time Communication**: Socket.IO for bidirectional event-based communication
- **Data Storage**: In-memory storage with interface-based design allowing easy database integration
- **Schema Validation**: Zod for runtime type checking and data validation
- **Session Management**: Express sessions with potential for database-backed session storage

### Design System
- **Component Library**: Custom shadcn/ui implementation with Radix UI primitives
- **Theme System**: CSS custom properties with light/dark mode support
- **Typography**: Inter font family with consistent sizing and weight scales
- **Color Palette**: Semantic color system with HSL values for better theming control
- **Responsive Design**: Mobile-first approach with Tailwind's responsive utilities

### Real-time Features
- **Instant Messaging**: Socket.IO events for sending and receiving messages
- **User Presence**: Online/offline status tracking with automatic cleanup on disconnect
- **Typing Indicators**: Real-time typing notifications with debounced updates
- **System Messages**: Automated join/leave notifications for user activity
- **Image Sharing**: Base64 image upload and display capabilities

### Data Models
- **Chat Users**: Username-based authentication with avatar support and online status
- **Messages**: Support for text, system, and image message types with timestamps
- **Typing State**: Temporary typing indicators managed through Socket.IO events

### Development Tools
- **Development Server**: Vite dev server with hot module replacement
- **Database Migrations**: Drizzle Kit for schema management (configured for PostgreSQL)
- **Code Quality**: TypeScript strict mode with comprehensive type checking
- **Build Process**: ESBuild for server bundling and Vite for client optimization

## External Dependencies

### Core Runtime Dependencies
- **@neondatabase/serverless**: PostgreSQL serverless driver for potential database integration
- **socket.io**: Real-time bidirectional event-based communication
- **express**: Web application framework for Node.js
- **react**: UI library with hooks and modern patterns
- **@tanstack/react-query**: Server state management and data synchronization

### UI and Styling
- **@radix-ui/***: Accessible UI primitives for complex components
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Type-safe variant API for component styling
- **clsx**: Utility for constructing className strings conditionally

### Development and Build Tools
- **vite**: Frontend build tool and development server
- **typescript**: Static type checking and enhanced developer experience
- **drizzle-kit**: Database schema management and migrations
- **esbuild**: JavaScript bundler for server-side code

### Form and Data Handling
- **react-hook-form**: Performant forms with minimal re-renders
- **@hookform/resolvers**: Validation resolvers for form schemas
- **zod**: TypeScript-first schema validation library
- **date-fns**: Modern JavaScript date utility library