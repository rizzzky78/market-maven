"use client";

import { motion } from "motion/react";
import { Search, AlertCircle } from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FC } from "react";

export const ShareNotFound: FC = () => {
  // Animation variants for staggered animation
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
      },
    },
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" data-testid="share-not-found">
      <motion.div
        className="max-w-3xl w-full space-y-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div variants={itemVariants} className="text-center space-y-4">
          <div className="inline-block">
            <Search className="w-20 h-20 text-brand mx-auto" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-wider font-(family-name:--font-array)">
            Oops! We couldn&apos;t find that page
          </h1>
          <p className="font-(family-name:--font-khand) text-lg text-foreground/80 max-w-lg mx-auto">
            We couldn&apos;t locate the page you&apos;re looking for. The URL
            might be incorrect or the page may have been moved.
          </p>
        </motion.div>
        <motion.div variants={itemVariants} className="pt-8 font-(family-name:--font-khand)">
          <Alert className="rounded-3xl">
            <AlertCircle className="size-5 text-destructive shrink-0" />
            <AlertTitle className="text-xl">Invalid Parameters Detected</AlertTitle>
            <AlertDescription className="text-lg">
              <span className="text-foreground/80">
                Please ensure your URL includes valid:
              </span>
              <ul className="list-disc text-foreground/70 list-inside mt-2 space-y-1 text-lg">
                <li>
                  Type (product-search, product-details, products-comparison, or
                  public-chat)
                </li>
                <li>Component ID must be a valid UUID</li>
              </ul>
            </AlertDescription>
          </Alert>
        </motion.div>
        <motion.div variants={itemVariants} className="text-center">
          <div className="font-(family-name:--font-khand) text-lg text-foreground/90 space-x-4">
            <Link
              href="/chat"
              className="hover:text-brand transition-colors"
            >
              Go Back to App
            </Link>
            <Link
              href="/terms-of-service"
              className="hover:text-brand transition-colors"
            >
              Terms of Service
            </Link>
            <Link
              href="/history"
              className="hover:text-brand transition-colors"
            >
              Chat History
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};
