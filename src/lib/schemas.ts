import { z } from "zod";

export const vendorContactSchema = z.object({
  contactPerson: z.string().trim().min(1, "Contact person is required").max(100, "Name must be less than 100 characters"),
  phone: z.string().trim().min(10, "Valid phone number required").max(15, "Phone must be less than 15 characters"),
  email: z.string().trim().email("Invalid email address").max(255, "Email must be less than 255 characters"),
  designation: z.string().trim().max(100, "Designation must be less than 100 characters").optional().or(z.literal("")),
});

export const vendorSchema = z.object({
  name: z.string().trim().min(1, "Vendor name is required").max(100, "Name must be less than 100 characters"),
  category: z.string().trim().min(1, "Category is required"),
  vendorType: z.string().min(1, "Vendor type is required"),
  contacts: z.array(vendorContactSchema).min(1, "At least one contact is required"),
});

export type VendorFormData = z.infer<typeof vendorSchema>;

export const employeeSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  email: z.string().trim().email("Invalid email address").max(255, "Email must be less than 255 characters"),
  phone: z.string().trim().min(10, "Valid phone number required").max(15, "Phone must be less than 15 characters"),
  department: z.string().trim().min(1, "Department is required").max(50, "Department must be less than 50 characters"),
  position: z.string().trim().min(1, "Position is required").max(50, "Position must be less than 50 characters"),
  joinDate: z.string().min(1, "Join date is required"),
  storeId: z.string().transform(v => v === "" ? null : v).pipe(z.string().uuid().nullable()).optional(),
  managerId: z.string().transform(v => v === "" ? null : v).pipe(z.string().uuid().nullable()).optional(),
  experienceYears: z.union([z.literal(""), z.coerce.number().min(0).max(50)]).transform(v => v === "" ? null : v).optional().nullable(),
  previousExperience: z.string().max(500).optional().nullable(),
  aspiration: z.string().max(500).optional().nullable(),
});

export type EmployeeFormData = z.infer<typeof employeeSchema>;
