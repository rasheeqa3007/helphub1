CREATE TABLE donation_contributions (
    id BIGSERIAL PRIMARY KEY,
    donation_id BIGINT NOT NULL REFERENCES donations(id),
    donor_id BIGINT NOT NULL REFERENCES users(id),
    amount NUMERIC(12,2),
    item_description VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_donation_contribution_has_offer CHECK (amount IS NOT NULL OR item_description IS NOT NULL),
    CONSTRAINT ck_donation_amount_positive CHECK (amount IS NULL OR amount > 0)
);
CREATE INDEX idx_donation_contributions_campaign ON donation_contributions(donation_id);
