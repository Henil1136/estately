import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeCriteria, propertyMatchesCriteria } from '../controllers/savedSearch.js'

test('normalizes only supported search filters and trims text values', () => {
  assert.deepEqual(normalizeCriteria({ city: ' Ahmedabad ', beds: '3', featured: 'true', sort: 'low', page: '4' }), {
    city: 'Ahmedabad', beds: '3', featured: true,
  })
})

test('rejects an empty saved search and invalid numeric filters', () => {
  assert.throws(() => normalizeCriteria({ page: '2', sort: 'popular' }), /Add at least one filter/)
  assert.throws(() => normalizeCriteria({ beds: '-1' }), /beds must be a non-negative number/)
  assert.throws(() => normalizeCriteria({ minPrice: '800', maxPrice: '200' }), /Minimum price must not exceed maximum price/)
})

test('matches a property across supported saved-search fields', () => {
  const property = {
    title: 'Bright family villa', description: 'Near school and park', city: 'Ahmedabad', locality: 'South Bopal',
    purpose: 'Buy', type: 'Villa', beds: 4, baths: 3, price: 12000000, area: 2400,
    amenities: ['Parking', 'Garden'], nearby_facilities: ['School'], featured: true,
  }
  assert.equal(propertyMatchesCriteria(property, {
    purpose: 'Buy', city: 'Ahmedabad', area: 'South Bopal', type: 'Villa', beds: '3', baths: '2',
    minPrice: '10000000', maxPrice: '15000000', minArea: '2000', amenity: 'garden', nearby: 'School', q: 'family Bopal', featured: true,
  }), true)
  assert.equal(propertyMatchesCriteria(property, { city: 'Mumbai' }), false)
  assert.equal(propertyMatchesCriteria(property, { maxPrice: '10000000' }), false)
  assert.equal(propertyMatchesCriteria({ ...property, featured: false }, { featured: true }), false)
})
