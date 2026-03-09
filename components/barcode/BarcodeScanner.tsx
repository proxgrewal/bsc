"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Html5Qrcode } from "html5-qrcode";
import Modal from "@/components/ui/Modal";

interface BarcodeScannerProps {
  open: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
}

export default function BarcodeScanner({
  open,
  onClose,
  onScan,
}: BarcodeScannerProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [error, setError] = useState("");
  const containerIdRef = useRef<string>(
    "barcode-scanner-" + Math.random().toString(36).slice(2)
  );
  // Use refs for callbacks to avoid re-triggering the effect
  const onScanRef = useRef(onScan);
  const onCloseRef = useRef(onClose);
  onScanRef.current = onScan;
  onCloseRef.current = onClose;

  const isRunningRef = useRef(false);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current && isRunningRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {
        // Scanner may already be stopped
      }
      isRunningRef.current = false;
    }
    scannerRef.current = null;
  }, []);

  useEffect(() => {
    if (!open) return;

    let mounted = true;
    const scannerId = containerIdRef.current;
    setError("");

    const startScanner = async () => {
      try {
        const scanner = new Html5Qrcode(scannerId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 150 },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            if (mounted) {
              onScanRef.current(decodedText);
              scanner.stop().catch(() => {});
              isRunningRef.current = false;
              onCloseRef.current();
            }
          },
          () => {}
        );
        if (mounted) {
          isRunningRef.current = true;
        }
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not access camera. Please check permissions."
          );
        }
      }
    };

    // Delay to ensure the DOM element is rendered inside the modal
    const timer = setTimeout(startScanner, 200);

    return () => {
      mounted = false;
      clearTimeout(timer);
      stopScanner();
    };
  }, [open, stopScanner]);

  return (
    <Modal open={open} onClose={onClose} title="Scan Barcode">
      <div className="space-y-4">
        <div
          id={containerIdRef.current}
          className="w-full rounded-lg overflow-hidden bg-black min-h-[250px]"
        />
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{error}</p>
            <p className="text-xs text-red-500 mt-1">
              Make sure camera permissions are enabled and you&apos;re using HTTPS
              or localhost.
            </p>
          </div>
        )}
        <p className="text-xs text-gray-500 text-center">
          Point your camera at a barcode to scan it.
        </p>
      </div>
    </Modal>
  );
}
