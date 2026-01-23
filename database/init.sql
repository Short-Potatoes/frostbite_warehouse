CREATE TABLE location (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT CHECK (type IN ('PRODUCER', 'WAREHOUSE', 'RETAILER', 'HOSPITAL')),
    city TEXT NOT NULL
);

CREATE TABLE product (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    min_temperature NUMERIC NOT NULL,
    max_temperature NUMERIC NOT NULL,
    CHECK (min_temperature <= max_temperature)
);

CREATE TABLE storage_unit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    min_temperature NUMERIC NOT NULL,
    max_temperature NUMERIC NOT NULL,
    capacity NUMERIC NOT NULL CHECK (capacity > 0),
    CHECK (min_temperature <= max_temperature)
);

CREATE TABLE routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    to_location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    capacity NUMERIC NOT NULL CHECK (capacity > 0),
    min_shipment NUMERIC NOT NULL CHECK (min_shipment >= 0)
);


CREATE TABLE demands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    min_quantity NUMERIC NOT NULL CHECK (min_quantity >= 0),
    max_quantity NUMERIC NOT NULL CHECK (max_quantity >= min_quantity)
);