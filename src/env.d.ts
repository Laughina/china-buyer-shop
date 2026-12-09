/// <reference path="../.astro/types.d.ts" />

type Role = 'admin' | 'operator';

declare namespace App {
  interface Locals {
    user: {
      id: number;
      email: string;
      name: string;
      role: Role;
    } | null;
  }
}
