('46c46337-192d-50b1-a077-35c66ca8ac0c', 'ce8f91e1-78d3-5576-91d0-ed3d428bb369', (SELECT id FROM public.categories WHERE slug = 'home-and-garden'), 'PROMOTION', 'Akcija na posteljnino', 'Demonstracijska ponudba: Akcija na posteljnino. Osebni nakup pri ponudniku.', NULL, NULL, 25, 'DRAFT', now(), now() + interval '30 days'),
('d69ddc6d-3eda-5671-b1b0-e0951f6e4c5d', '2f00eba4-e070-5127-a4e1-8e1d217ad52a', (SELECT id FROM public.categories WHERE slug = 'food-and-drinks'), 'PROMOTION', 'Popust na domače sladice', 'Demonstracijska ponudba: Popust na domače sladice. Osebni nakup pri ponudniku.', NULL, NULL, 15, 'DRAFT', now(), now() + interval '30 days'),
('bf66c0f1-23d0-5464-910b-6fccb021c759', 'fb977183-d203-5e32-a301-e244f3e1bdb6', (SELECT id FROM public.categories WHERE slug = 'fashion'), 'PROMOTION', 'Akcija na šale', 'Demonstracijska ponudba: Akcija na šale. Osebni nakup pri ponudniku.', NULL, NULL, 20, 'DRAFT', now(), now() + interval '30 days'),
('0c19d786-ebcc-590f-a1a3-200647565aff', '0d019304-e666-5b56-a8e8-7ced61af3837', (SELECT id FROM public.categories WHERE slug = 'electronics'), 'PROMOTION', 'Popust na slušalke', 'Demonstracijska ponudba: Popust na slušalke. Osebni nakup pri ponudniku.', NULL, NULL, 15, 'DRAFT', now(), now() + interval '30 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.offer_inventory (offer_id, total_quantity)
VALUES
('93f4be27-614c-54d4-81ed-e8e5c45e0156', 0),
('aceab01d-2600-57ab-81dc-08748511bff7', 1),
('84e14f04-65d3-5e21-84cb-d4b289253f9c', 5),
('44cb6955-878e-557c-a0f7-4fceb8bc6fef', 12),
('95fc1940-6b01-5056-8bfe-4e5b87f64f95', 25),
('d86b01f1-58cd-5c4e-9ae2-9fd7064d86d9', 0),
('783e610c-dfef-51eb-8999-a26526552dd5', 1),
('887d27a8-fc21-51c3-bc80-0ee9577ade36', 5),
('4d362b75-b247-59aa-844d-588c7285f8f6', 12),
('db2cb24f-aacf-5399-b8bf-a74fae77e579', 25),
('0ae9178c-1533-5061-aa00-a4116f8806bc', 0),
('4066179c-0743-56b5-baf1-1b9de1c614cf', 1),
('f908b74d-2595-5082-9905-723e07ffb11a', 5),
('7b594377-fb0d-58a5-87f8-3eca436ec6bd', 12),
('7bdfeafd-9111-5797-bc7d-ede30d25eb81', 25),
('ad1b1a7c-71c3-5fc5-b1b3-d74bd243264e', 0)
ON CONFLICT (offer_id) DO NOTHING;

INSERT INTO public.pickup_slots (id, offer_id, starts_at, ends_at)
VALUES
('89e4a2c9-762b-567d-997a-aaf67f6c136d', '93f4be27-614c-54d4-81ed-e8e5c45e0156', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('24ec8d10-f3f3-50d9-83a0-95eb7fbb9f2a', '93f4be27-614c-54d4-81ed-e8e5c45e0156', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('aa9fdab3-117c-5abb-a77c-bcf1645840a3', '93f4be27-614c-54d4-81ed-e8e5c45e0156', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('36e6cd4e-4077-5950-a089-d3e532472639', 'aceab01d-2600-57ab-81dc-08748511bff7', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('0056a154-e3c3-5dfb-830b-5eee9df31e8f', 'aceab01d-2600-57ab-81dc-08748511bff7', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('6554b744-36c3-5b6a-b694-39f605aae16b', 'aceab01d-2600-57ab-81dc-08748511bff7', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('1324788f-f7bd-579f-9050-c3bde9488cd4', '84e14f04-65d3-5e21-84cb-d4b289253f9c', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('a6a92463-8436-5b57-9228-3f0b30b78ae4', '84e14f04-65d3-5e21-84cb-d4b289253f9c', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('c258e1e4-2f7a-5c68-9bb4-b728b90f601d', '84e14f04-65d3-5e21-84cb-d4b289253f9c', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('6c271627-be70-534c-86a8-6497a126735f', '44cb6955-878e-557c-a0f7-4fceb8bc6fef', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('d53aa46f-6e20-51a3-a6ea-862a04cbf0b7', '44cb6955-878e-557c-a0f7-4fceb8bc6fef', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('b9c3fe20-ee09-55e5-9794-2b9e938fe0e5', '44cb6955-878e-557c-a0f7-4fceb8bc6fef', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('292c477a-2134-5f66-98f2-3f2f19f2de54', '95fc1940-6b01-5056-8bfe-4e5b87f64f95', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('581e516c-58e9-5ef6-9883-26bbae3f663a', '95fc1940-6b01-5056-8bfe-4e5b87f64f95', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('7a4eb5de-ffa5-58e5-9093-ed8347ad1763', '95fc1940-6b01-5056-8bfe-4e5b87f64f95', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('98fd82db-ebe1-59bd-931e-2b580b335b9d', 'd86b01f1-58cd-5c4e-9ae2-9fd7064d86d9', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('a2e6ea83-afaf-5b8d-9355-fd4812218565', 'd86b01f1-58cd-5c4e-9ae2-9fd7064d86d9', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('3b213e1b-7e18-5a58-83da-28b430d75075', 'd86b01f1-58cd-5c4e-9ae2-9fd7064d86d9', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '3 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('6bf1047b-df38-5300-95e2-8317b92779c1', '783e610c-dfef-51eb-8999-a26526552dd5', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('536bf5d8-b258-50c2-aa8e-f01d41a26e3f', '783e610c-dfef-51eb-8999-a26526552dd5', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('b9a5ef9d-0bac-5944-80c8-42cb67c75c66', '887d27a8-fc21-51c3-bc80-0ee9577ade36', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('5098d593-c0d8-5da3-88c4-5316d8d20738', '887d27a8-fc21-51c3-bc80-0ee9577ade36', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('9d79d84e-b75f-5c58-9be1-2178e0e2cbd0', '4d362b75-b247-59aa-844d-588c7285f8f6', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('5bd94f18-6128-5caa-8aaf-c0a7388c44f7', '4d362b75-b247-59aa-844d-588c7285f8f6', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('7b55a210-b411-5103-a65a-0f497eb022d4', 'db2cb24f-aacf-5399-b8bf-a74fae77e579', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('88772ea5-1139-54ad-a6da-93f36e15f738', 'db2cb24f-aacf-5399-b8bf-a74fae77e579', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('23146eac-cd90-5427-a32b-f081b715bc87', '0ae9178c-1533-5061-aa00-a4116f8806bc', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('5d042835-62d8-5ff8-bf9e-ecb601fba653', '0ae9178c-1533-5061-aa00-a4116f8806bc', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('9e1fa0e1-f134-5e1a-a179-5e921daab335', '4066179c-0743-56b5-baf1-1b9de1c614cf', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('99b847a8-1827-5b56-851f-c27baaef13f4', '4066179c-0743-56b5-baf1-1b9de1c614cf', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('e1054769-eac3-5309-9c95-ac04a685883b', 'f908b74d-2595-5082-9905-723e07ffb11a', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('f050d6a8-f8d4-5c14-9765-53be4e1c3d04', 'f908b74d-2595-5082-9905-723e07ffb11a', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('f7388ba2-4d34-50bb-be6f-44e5d110a609', '7b594377-fb0d-58a5-87f8-3eca436ec6bd', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('c2c52c03-b09b-55e6-93d6-1e37d61ff4d8', '7b594377-fb0d-58a5-87f8-3eca436ec6bd', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('de973a7a-7dbb-5592-953a-6e2aef0e903f', '7bdfeafd-9111-5797-bc7d-ede30d25eb81', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('d00a1940-7519-5e95-9717-3a9cf79b8be0', '7bdfeafd-9111-5797-bc7d-ede30d25eb81', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('8d824942-9756-5095-bfd0-d0904ddeac6f', 'ad1b1a7c-71c3-5fc5-b1b3-d74bd243264e', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '1 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours'),
('91bd7711-51e0-59d1-b4ac-ad12bd75f560', 'ad1b1a7c-71c3-5fc5-b1b3-d74bd243264e', (date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana', ((date_trunc('day', now() AT TIME ZONE 'Europe/Ljubljana') + interval '2 days 10 hours') AT TIME ZONE 'Europe/Ljubljana') + interval '2 hours')
ON CONFLICT (id) DO NOTHING;

-- Preverjanje izvornih demonstracijskih zapisov; napaka razveljavi transakcijo.
 demonstracijskih zapisov; napaka razveljavi transakcijo.
DO $$
BEGIN
    IF (SELECT count(*) FROM public.businesses WHERE id IN ('9bdba22f-c418-52f7-9c88-85c794f2cee8', '8743e4e5-95fb-5994-a0a0-039351cabb0e', 'e8795f5c-bc0a-50a2-814c-77ef81a2f4af', '0cd21dc2-a56c-5a6e-96dc-0a4dc21ff15f', '51a661df-c701-55c2-8089-a71227386448', '52e64b6c-a523-5108-b148-9a8953d4fb54')) <> 6 THEN
        RAISE EXCEPTION 'Seed check failed: businesses';
    END IF;
    IF (SELECT count(*) FROM public.business_locations WHERE id IN ('dad89dbe-0320-5725-bf3a-adcf3826a66e', 'e08d9d83-64c1-582b-912c-1b0fe6042d52', '81b2477c-67df-5179-bd55-fed4a46a25fc', '1ff4408e-1d53-50dd-b3e4-5ca87bc8f6e2', 'b207c973-7e79-5eae-bccc-4ca452c6aaf0', '6143f7d3-3819-5c52-9f74-36097674e355')) <> 6 THEN
        RAISE EXCEPTION 'Seed check failed: business_locations';
    END IF;
    IF (SELECT count(*) FROM public.offers WHERE id IN ('49f62909-b263-5bb4-9c3c-6cc096642460', '4d7db72d-5d96-5614-a84e-3b97855c6b34', 'd09e4449-bd18-570c-94dd-a605dd7f9654', '5cfeb65e-7792-5220-9717-c7fdb57b75d3', 'eb8546b3-9b50-5a86-8fe7-eb5b159c8b6b', 'd824c5ae-10c9-5005-8ce1-2bdb040e7760', '0f2a3737-54bc-58ac-9c93-c6512fb6a648', 'a24a7af0-f7e8-54bd-8c9f-9ac87a8e66aa', '5882e6a1-2448-5056-8d8a-34b83f00ed04', '9594f737-7e05-529b-99de-53b917acf2fc', 'cd1bec2b-89fe-570f-a16b-7f017c0a6ef1', '2d3bcd86-74f9-53f9-8019-1b069b7494f3', 'a99bc841-0653-57a5-9d16-eade1975732e', '6610da27-ad97-5af2-92fb-6a60db0384b8', '3815c100-5b34-5e81-b048-3d47f36cfca6', '0620a515-73b3-59a3-a48f-1b477356aa4e', 'fd447a78-a361-5ce4-a511-bef6f461eb8d')) <> 17 THEN
        RAISE EXCEPTION 'Seed check failed: offers';
    END IF;
    IF (SELECT count(*) FROM public.offer_inventory WHERE offer_id IN ('49f62909-b263-5bb4-9c3c-6cc096642460', 'd09e4449-bd18-570c-94dd-a605dd7f9654', 'eb8546b3-9b50-5a86-8fe7-eb5b159c8b6b', '0f2a3737-54bc-58ac-9c93-c6512fb6a648', '5882e6a1-2448-5056-8d8a-34b83f00ed04', 'cd1bec2b-89fe-570f-a16b-7f017c0a6ef1', 'a99bc841-0653-57a5-9d16-eade1975732e', '0620a515-73b3-59a3-a48f-1b477356aa4e')) <> 8 THEN
        RAISE EXCEPTION 'Seed check failed: offer_inventory';
    END IF;
    IF (SELECT count(*) FROM public.pickup_slots WHERE id IN ('d9e67498-29a7-5184-ab08-d359de4d42e4', '1802136b-7f99-53dd-9090-b6c6c40fce5a', '01ad77f2-04e3-5865-8b1c-64a3ec5ad450', '659de489-f763-50bd-b3b0-c14270a6769a', 'd5788140-b0e9-57f7-a523-88ef695c8209', '93486d33-d93f-504c-b8d9-51b16abcbfed', '92f31f91-aa9c-5868-b8bb-c515b8cb5a1a', '64b10884-3cdc-5de3-8be5-d0615c2c2d23', 'b193ae7e-2463-5330-a8c4-ca1918b910be', '09bf1ced-c693-59ff-ab57-741ee95a940e')) <> 10 THEN
        RAISE EXCEPTION 'Seed check failed: pickup_slots';
    END IF;
END;
$$;


DO $$
BEGIN
    IF (SELECT count(*) FROM public.businesses WHERE id IN ('9998e162-b362-58f8-ad53-fb7c0c57ace4', '853d9830-fd61-5367-b198-049eff59333e', '3edc5fce-4db8-5063-affd-ffa4129efec8', '3955e81b-bc78-5592-823c-db027912d187', 'b4906042-ced9-5981-9be7-d6fe63887409', 'b133de0a-6f85-5722-bd22-7c039d01c729')) <> 6 THEN
        RAISE EXCEPTION 'Expanded seed check failed: businesses';
    END IF;
    IF (SELECT count(*) FROM public.business_locations WHERE id IN ('2f00eba4-e070-5127-a4e1-8e1d217ad52a', '87260fa6-2716-5469-9d92-1675a5ca95e5', 'fb977183-d203-5e32-a301-e244f3e1bdb6', 'dfba34ed-541d-5313-b3c9-17e587cf8b45', '0d019304-e666-5b56-a8e8-7ced61af3837', 'c3481396-43c2-56c5-bbd9-040cfa091e9c', '39fae2f0-3671-5c20-b34b-f0e8f5d72aee', '0b4ee207-7ab1-5f6b-8def-9a4e01cf2b22', 'ce8f91e1-78d3-5576-91d0-ed3d428bb369')) <> 9 THEN
        RAISE EXCEPTION 'Expanded seed check failed: business_locations';
    END IF;
    IF (SELECT count(*) FROM public.offers WHERE id IN ('93f4be27-614c-54d4-81ed-e8e5c45e0156', 'aceab01d-2600-57ab-81dc-08748511bff7', '84e14f04-65d3-5e21-84cb-d4b289253f9c', '44cb6955-878e-557c-a0f7-4fceb8bc6fef', '95fc1940-6b01-5056-8bfe-4e5b87f64f95', 'd86b01f1-58cd-5c4e-9ae2-9fd7064d86d9', '783e610c-dfef-51eb-8999-a26526552dd5', '887d27a8-fc21-51c3-bc80-0ee9577ade36', '4d362b75-b247-59aa-844d-588c7285f8f6', 'db2cb24f-aacf-5399-b8bf-a74fae77e579', '0ae9178c-1533-5061-aa00-a4116f8806bc', '4066179c-0743-56b5-baf1-1b9de1c614cf', 'f908b74d-2595-5082-9905-723e07ffb11a', '7b594377-fb0d-58a5-87f8-3eca436ec6bd', '7bdfeafd-9111-5797-bc7d-ede30d25eb81', 'ad1b1a7c-71c3-5fc5-b1b3-d74bd243264e', '70a8e604-d6e7-5fd9-a61e-d4ea1d31fb23', 'ec4fbb6f-de06-52fa-b922-36fee6dcd1ce', 'd31ca536-426c-56a1-a4bf-8aadeaa27ca8', 'a6184c9f-b42b-5e29-a6ba-0450b301d0fc', '7981f70a-6de4-550e-97ab-2bb564a81e01', 'c13abdd9-9dba-57b7-b627-1ff2d1acafe4', 'ffbf6ffc-d5c6-5c99-bd36-9a67e9bb0aa9', 'f89ee09d-3de8-50df-8ea8
        RAISE EXCEPTION 'Expanded seed check failed: offers';
    END IF;
    IF (SELECT count(*) FROM public.offer_inventory WHERE offer_id IN ('93f4be27-614c-54d4-81ed-e8e5c45e0156', 'aceab01d-2600-57ab-81dc-08748511bff7', '84e14f04-65d3-5e21-84cb-d4b289253f9c', '44cb6955-878e-557c-a0f7-4fceb8bc6fef', '95fc1940-6b01-5056-8bfe-4e5b87f64f95', 'd86b01f1-58cd-5c4e-9ae2-9fd7064d86d9', '783e610c-dfef-51eb-8999-a26526552dd5', '887d27a8-fc21-51c3-bc80-0ee9577ade36', '4d362b75-b247-59aa-844d-588c7285f8f6', 'db2cb24f-aacf-5399-b8bf-a74fae77e579', '0ae9178c-1533-5061-aa00-a4116f8806bc', '4066179c-0743-56b5-baf1-1b9de1c614cf', 'f908b74d-2595-5082-9905-723e07ffb11a', '7b594377-fb0d-58a5-87f8-3eca436ec6bd', '7bdfeafd-9111-5797-bc7d-ede30d25eb81', 'ad1b1a7c-71c3-5fc5-b1b3-d74bd243264e')) <> 16 THEN
        RAISE EXCEPTION 'Expanded seed check failed: offer_inventory';
    END IF;
    IF (SELECT count(*) FROM public.pickup_slots WHERE id IN ('89e4a2c9-762b-567d-997a-aaf67f6c136d', '24ec8d10-f3f3-50d9-83a0-95eb7fbb9f2a', 'aa9fdab3-117c-5abb-a77c-bcf1645840a3', '36e6cd4e-4077-5950-a089-d3e532472639', '0056a154-e3c3-5dfb-830b-5eee9df31e8f', '6554b744-36c3-5b6a-b694-39f605aae16b', '1324788f-f7bd-579f-9050-c3bde9488cd4', 'a6a92463-8436-5b57-9228-3f0b30b78ae4', 'c258e1e4-2f7a-5c68-9bb4-b728b90f601d', '6c271627-be70-534c-86a8-6497a126735f', 'd53aa46f-6e20-51a3-a6ea-862a04cbf0b7', 'b9c3fe20-ee09-55e5-9794-2b9e938fe0e5', '292c477a-2134-5f66-98f2-3f2f19f2de54', '581e516c-58e9-5ef6-9883-26bbae3f663a', '7a4eb5de-ffa5-58e5-9093-ed8347ad1763', '98fd82db-ebe1-59bd-931e-2b580b335b9d', 'a2e6ea83-afaf-5b8d-9355-fd4812218565', '3b213e1b-7e18-5a58-83da-28b430d75075', '6bf1047b-df38-5300-95e2-8317b92779c1', '536bf5d8-b258-50c2-aa8e-f01d41a26e3f', 'b9a5ef9d-0bac-5944-80c8-42cb67c75c66', '5098d593-c0d8-5da3-88c4-5316d8d20738', '9d79d84e-b75f-5c58-9be1-2178e0e2cbd0', '5bd94f18-6128-5ca
        RAISE EXCEPTION 'Expanded seed check failed: pickup_slots';
    END IF;
END;
$$;

COMMIT;

SELECT 'PASS: demo seed – 12 podjetij, 15 poslovalnic, 48 ponudb, 24 zalog, 48 terminov' AS result;
