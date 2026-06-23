
-- Subscriptions: split ALL into per-command policies
DROP POLICY IF EXISTS subs_own ON public.subscriptions;

CREATE POLICY subs_select_own ON public.subscriptions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_staff(auth.uid()));

CREATE POLICY subs_insert_own ON public.subscriptions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY subs_update_staff ON public.subscriptions
  FOR UPDATE TO authenticated
  USING (public.is_staff(auth.uid()))
  WITH CHECK (public.is_staff(auth.uid()));

CREATE POLICY subs_delete_staff ON public.subscriptions
  FOR DELETE TO authenticated
  USING (public.is_staff(auth.uid()));

-- Storage: scope product-images SELECT to objects referenced by active products
DROP POLICY IF EXISTS product_images_public_read ON storage.objects;

CREATE POLICY product_images_active_read ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'product-images'
    AND EXISTS (
      SELECT 1
      FROM public.product_images pi
      JOIN public.products p ON p.id = pi.product_id
      WHERE p.active = true
        AND (pi.url LIKE '%/' || name OR pi.url LIKE '%/' || name || '?%')
    )
  );

-- Staff can still manage all product images
CREATE POLICY product_images_staff_all ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'product-images' AND public.is_staff(auth.uid()))
  WITH CHECK (bucket_id = 'product-images' AND public.is_staff(auth.uid()));
