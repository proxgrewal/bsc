"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Quagga from "@ericblade/quagga2";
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
  const [error, setError] = useState("");
  const videoRef = useRef<HTMLDivElement>(null);
  const isRunningRef = useRef(false);
  const onScanRef = useRef(onScan);
  const onCloseRef = useRef(onClose);
  onScanRef.current = onScan;
  onCloseRef.current = onClose;

  const stopScanner = useCallback(() => {
    if (isRunningRef.current) {
      try {
        Quagga.stop();
      } catch {
        // Scanner may already be stopped
      }
      isRunningRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!open || !videoRef.current) return;

    let mounted = true;
    setError("");

    const startScanner = () => {
      Quagga.init(
        {
          inputStream: {
            type: "LiveStream",
            target: videoRef.current!,
            constraints: {
              facingMode: "environment",
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          },
          decoder: {
            readers: [
              "ean_reader",
              "ean_8_reader",
              "upc_reader",
              "upc_e_reader",
              "code_128_reader",
              "code_39_reader",
              "code_93_reader",
              "i2of5_reader",
            ],
            multiple: false,
          },
          locate: true,
          frequency: 20,
        },
        (err) => {
          if (err) {
            if (mounted) {
              setError(
                err instanceof Error
                  ? err.message
                  : "Could not access camera. Please check permissions."
              );
            }
            return;
          }
          if (mounted) {
            Quagga.start();
            isRunningRef.current = true;
          }
        }
      );

      Quagga.onDetected((result) => {
        if (!mounted || !result.codeResult?.code) return;
        mounted = false;
        stopScanner();
        onScanRef.current(result.codeResult.code);
        onCloseRef.current();
      });
    };

    const timer = setTimeout(startScanner, 100);

    return () => {
      mounted = false;
      clearTimeout(timer);
      Quagga.offDetected();
      stopScanner();
    };
  }, [open, stopScanner]);

  return (
    <Modal open={open} onClose={onClose} title="Scan Barcode">
      <div className="space-y-4">
        <div
          ref={videoRef}
          className="w-full rounded-lg overflow-hidden bg-black min-h-[250px] [&>video]:w-full [&>video]:h-auto [&>canvas]:hidden"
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
