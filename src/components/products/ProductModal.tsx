import React, { useEffect, useRef, useState } from "react";
import styles from "./ProductModal.module.css";
import CustomSelect from "@/components/ui/CustomSelect";
import {
  createCategory,
  createProduct,
  fetchBrands,
  fetchCategories,
  fetchProductById,
  fetchUnits,
  fetchVendorsList,
  updateProduct,
  type BrandItem,
  type CategoryItem,
  type ProductItem,
  type VendorItem,
} from "@/lib/dashboardApi";
import { formatDateTime } from "@/lib/activityHelpers";
import { showSuccessToast } from "@/components/ui/CustomToast";
import { FiChevronLeft, FiEdit2, FiImage, FiPackage, FiPlus, FiX } from "react-icons/fi";

export type ProductModalMode = "create" | "view" | "edit";

interface ProductModalProps {
  isOpen: boolean;
  mode: ProductModalMode;
  productId?: number | string | null;
  initialProduct?: ProductItem | null;
  onClose: () => void;
  onSuccess: () => void;
  onModeChange?: (mode: ProductModalMode) => void;
}

const STATUS_OPTIONS = [
  { label: "Active", value: "Active" },
  { label: "Inactive", value: "Inactive" },
  { label: "Draft", value: "Draft" },
];

export default function ProductModal({
  isOpen,
  mode,
  productId,
  initialProduct,
  onClose,
  onSuccess,
  onModeChange,
}: ProductModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isReadOnly = mode === "view";

  const [productName, setProductName] = useState("");
  const [sku, setSku] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandName, setBrandName] = useState("");
  const [unitId, setUnitId] = useState("1");
  const [quantity, setQuantity] = useState("");
  const [purchaseRate, setPurchaseRate] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [lowStockLimit, setLowStockLimit] = useState("10");
  const [status, setStatus] = useState<"Active" | "Inactive" | "Draft">("Active");
  const [addVarient, setAddVarient] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string | undefined>(undefined);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [vendors, setVendors] = useState<VendorItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    Promise.all([
      fetchCategories(),
      fetchVendorsList(),
      fetchBrands(),
      fetchUnits(),
    ]).then(([cats, vends, brs, uns]) => {
      if (!isMounted) return;
      setCategories(cats || []);
      setVendors(vends || []);
      setBrands(brs || []);
      if (uns && uns.length > 0 && !unitId) {
        setUnitId(String(uns[0].unitId || uns[0].id || 1));
      }
    });
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const populateForm = (prod: ProductItem | null | undefined) => {
    if (!prod) {
      setProductName("");
      setSku("");
      setVendorId("");
      setCategoryId("");
      setBrandName("");
      setQuantity("");
      setPurchaseRate("");
      setSellingPrice("");
      setLowStockLimit("10");
      setStatus("Active");
      setAddVarient("");
      setImages([]);
      setUpdatedAt(undefined);
      return;
    }
    setProductName(prod.productName || "");
    setSku(prod.sku || "");
    const vId = prod.vendorId || prod.vendor?.vendorId || prod.vendor?.id;
    setVendorId(vId ? String(vId) : "");
    setCategoryId(prod.categoryId ? String(prod.categoryId) : "");
    const bName = prod.brand?.brandName || prod.brand?.name || "";
    if (bName) {
      setBrandName(bName);
    } else if (prod.brandId) {
      const matched = brands.find((b) => String(b.brandId || b.id) === String(prod.brandId));
      setBrandName(matched ? matched.brandName || matched.name || "" : "");
    } else {
      setBrandName("");
    }
    setUnitId(prod.unitId ? String(prod.unitId) : "1");
    setQuantity(prod.quantity !== undefined ? String(prod.quantity) : "");
    setPurchaseRate(prod.purchaseRate !== undefined ? String(prod.purchaseRate) : "");
    setSellingPrice(prod.sellingPrice !== undefined ? String(prod.sellingPrice) : "");
    setLowStockLimit(prod.lowStockLimit !== undefined ? String(prod.lowStockLimit) : "10");
    setStatus((prod.status as "Active" | "Inactive" | "Draft") || "Active");
    setAddVarient(prod.addVarient || "");
    setImages(prod.imageUrl ? [prod.imageUrl] : []);
    setUpdatedAt(prod.updatedAt || prod.createdAt);
  };

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg("");
    if (mode === "create") {
      populateForm(null);
      return;
    }
    if (initialProduct) {
      populateForm(initialProduct);
    }
    if (productId) {
      let isMounted = true;
      fetchProductById(productId).then((prod) => {
        if (isMounted && prod) populateForm(prod);
      });
      return () => {
        isMounted = false;
      };
    }
  }, [isOpen, mode, productId, initialProduct]);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImages((prev) => [reader.result as string, ...prev.slice(0, 2)]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddCategory = async (label: string) => {
    const created = await createCategory(label);
    if (created?.success && created.data) {
      const cats = await fetchCategories();
      setCategories(cats || []);
      const newId = created.data.categoryId || created.data.id;
      if (newId) setCategoryId(String(newId));
      return String(newId || "");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    setErrorMsg("");

    if (!productName.trim() || !sku.trim() || !categoryId) {
      setErrorMsg("Please fill Product Name, SKU, and Category.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        productName: productName.trim(),
        sku: sku.trim(),
        categoryId: Number(categoryId),
        vendorId: vendorId ? Number(vendorId) : undefined,
        brandName: brandName.trim() || undefined,
        unitId: Number(unitId) || 1,
        quantity: Number(quantity) || 0,
        purchaseRate: Number(purchaseRate) || 0,
        sellingPrice: Number(sellingPrice) || 0,
        lowStockLimit: Number(lowStockLimit) || 10,
        status,
        addVarient: addVarient.trim() || undefined,
        imageUrl: images[0] || undefined,
      };

      const res =
        mode === "edit" && productId
          ? await updateProduct(productId, payload)
          : await createProduct(payload);

      if (res?.success) {
        showSuccessToast(
          mode === "edit" ? "Product Updated" : "Product Created",
          `${productName.trim()} has been saved.`,
          <FiPackage size={28} />
        );
        onSuccess();
        onClose();
      } else {
        setErrorMsg(res?.message || "Failed to save product.");
      }
    } catch {
      setErrorMsg("An error occurred while saving the product.");
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle =
    mode === "view"
      ? "View Product in detail"
      : mode === "edit"
      ? "Edit Product"
      : "New Product";

  const vendorOptions = vendors.map((v) => ({
    label: String(v.vendorName || v.companyName || v.name || "Vendor"),
    value: String(v.vendorId || v.id || ""),
  }));

  const categoryOptions = categories.map((c) => ({
    label: String(c.categoryName || c.name || "Category"),
    value: String(c.categoryId || c.id || ""),
  }));

  return (
    <div className={styles.overlay} onClick={onClose}>
      <form className={styles.modal} onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <button type="button" className={styles.backBtn} onClick={onClose} aria-label="Back">
              <FiChevronLeft size={18} />
            </button>
            <h2 className={styles.title}>{modalTitle}</h2>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <div className={styles.body}>
          {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}

          <div className={styles.col}>
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <h3 className={styles.sectionTitle}>Basic information</h3>
                {mode === "view" && onModeChange && (
                  <button
                    type="button"
                    className={styles.sectionEditBtn}
                    onClick={() => onModeChange("edit")}
                    title="Edit Product"
                  >
                    <FiEdit2 size={15} />
                  </button>
                )}
              </div>
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label className={styles.label}>
                    Product Name <span className={styles.required}>*</span>
                  </label>
                  <input
                    className={styles.input}
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="e.g. Aavin Milk"
                    disabled={isReadOnly}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>
                    Vendor <span className={styles.required}>*</span>
                  </label>
                  <CustomSelect
                    options={vendorOptions}
                    value={vendorId}
                    onChange={(v) => !isReadOnly && setVendorId(v)}
                    placeholder="Select Vendor"
                    width="100%"
                    height="38px"
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>
                    Category <span className={styles.required}>*</span>
                  </label>
                  <CustomSelect
                    options={categoryOptions}
                    value={categoryId}
                    onChange={(v) => !isReadOnly && setCategoryId(v)}
                    placeholder="Select Category"
                    width="100%"
                    height="38px"
                    onAddNew={!isReadOnly ? handleAddCategory : undefined}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>
                    Brand <span className={styles.required}>*</span>
                  </label>
                  <input
                    className={styles.input}
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="e.g. TNCMPFL"
                    disabled={isReadOnly}
                  />
                </div>
              </div>
            </div>

            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <h3 className={styles.sectionTitle}>Inventory</h3>
              </div>
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label className={styles.label}>Quantity</label>
                  <input
                    type="number"
                    className={styles.input}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="100"
                    disabled={isReadOnly}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>SKU</label>
                  <input
                    className={styles.input}
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="MLK-AAVN"
                    disabled={isReadOnly}
                  />
                </div>
              </div>
            </div>

            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <h3 className={styles.sectionTitle}>Pricing</h3>
              </div>
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label className={styles.label}>Purchase Price</label>
                  <input
                    type="number"
                    className={styles.input}
                    value={purchaseRate}
                    onChange={(e) => setPurchaseRate(e.target.value)}
                    placeholder="68.00"
                    disabled={isReadOnly}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Selling Price</label>
                  <input
                    type="number"
                    className={styles.input}
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    placeholder="88.00"
                    disabled={isReadOnly}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className={styles.col}>
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <h3 className={styles.sectionTitle}>Product image</h3>
              </div>
              <div className={styles.uploadRow}>
                {!isReadOnly && (
                  <div
                    className={styles.uploadBox}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FiImage size={22} color="#64748b" />
                    <span>
                      <span className={styles.uploadLink}>Click to upload</span> or drag and drop
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={handleImageUpload}
                    />
                  </div>
                )}
                {images.map((src, i) => (
                  <div key={i} className={styles.previewBox}>
                    <img src={src} alt="Product" className={styles.previewImg} />
                    {!isReadOnly && (
                      <button
                        type="button"
                        className={styles.removeImgBtn}
                        onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                      >
                        <FiX size={12} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <h3 className={styles.sectionTitle}>Variant</h3>
              </div>
              <div className={styles.variantRow}>
                <input
                  className={styles.variantInput}
                  value={addVarient}
                  onChange={(e) => setAddVarient(e.target.value)}
                  placeholder="Product variant"
                  disabled={isReadOnly}
                />
                {!isReadOnly && (
                  <button
                    type="button"
                    className={styles.addVariantBtn}
                    onClick={() => {
                      if (!addVarient.trim()) setAddVarient("Standard");
                    }}
                  >
                    <FiPlus size={14} /> Add variant
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            {!isReadOnly ? (
              <CustomSelect
                options={STATUS_OPTIONS}
                value={status}
                onChange={(val) => setStatus(val as "Active" | "Inactive" | "Draft")}
                width="130px"
                height="36px"
              />
            ) : (
              updatedAt && (
                <span className={styles.metaTime}>
                  Last updated: {formatDateTime(updatedAt)}
                </span>
              )
            )}
          </div>
          <div className={styles.footerRight}>
            {isReadOnly ? (
              <>
                {onModeChange && (
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    onClick={() => onModeChange("edit")}
                  >
                    Edit
                  </button>
                )}
                <button type="button" className={styles.primaryBtn} onClick={onClose}>
                  Close
                </button>
              </>
            ) : (
              <>
                <button type="button" className={styles.cancelBtn} onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn} disabled={submitting}>
                  {submitting
                    ? "Saving..."
                    : mode === "edit"
                    ? "Update Product"
                    : "Save Product"}
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
