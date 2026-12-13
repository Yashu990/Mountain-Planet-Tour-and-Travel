import { Bus, Car, CarFront, Plane, Truck } from 'lucide-react';
import type { Vehicle } from '../data/services';

export const VEHICLE_ICON: Record<Vehicle['icon'], typeof Plane> = { car: CarFront, suv: Car, jeep: Truck, van: Bus, bus: Bus, plane: Plane };
