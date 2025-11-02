const API_BASE_URL = 'http://localhost:5000';

const getInitialFromType = (type) => {
  const initials = {
    recycling: 'R',
    ewaste: 'E',
    community: 'C',
    donation: 'D',
  };
  return initials[type] || 'L';
};

const getTypeName = (type) => {
  const names = {
    recycling: 'Recycling Bins',
    ewaste: 'E-Waste Bins',
    community: 'Community Sites',
    donation: 'Donation Centers',
  };
  return names[type] || 'Location';
};

const getColorFromType = (type) => {
  const colors = {
    recycling: '#10B981',
    ewaste: '#3B82F6',
    community: '#8B5CF6',
    donation: '#F59E0B',
  };
  return colors[type] || '#64748B';
};

const transformApiData = (apiData, filterType) => {
  let features = [];
 
  if (apiData.features) {
    features = apiData.features;
  } else if (apiData.records) {
    features = apiData.records;
  } else if (Array.isArray(apiData)) {
    features = apiData;
  } else {
    return [];
  }
 
  return features.map((feature, index) => {
    const properties = feature.properties || {};
    const geometry = feature.geometry || {};
   
    let name = '';
    let address = '';
    let postalCode = '';
    let description = '';
   
    if (filterType === 'recycling') {
      const descriptionHtml = properties.Description || '';
      if (descriptionHtml) {
        const buildingNameMatch = descriptionHtml.match(/ADDRESSBUILDINGNAME<\/th>\s*<td>([^<]*)<\/td>/);
        const buildingName = buildingNameMatch ? buildingNameMatch[1] : '';
       
        const blockNumberMatch = descriptionHtml.match(/ADDRESSBLOCKHOUSENUMBER<\/th>\s*<td>([^<]*)<\/td>/);
        const blockNumber = blockNumberMatch ? blockNumberMatch[1] : '';
       
        const streetNameMatch = descriptionHtml.match(/ADDRESSSTREETNAME<\/th>\s*<td>([^<]*)<\/td>/);
        const streetName = streetNameMatch ? streetNameMatch[1] : '';
       
        const postalCodeMatch = descriptionHtml.match(/ADDRESSPOSTALCODE<\/th>\s*<td>([^<]*)<\/td>/);
        postalCode = postalCodeMatch ? postalCodeMatch[1] : '';
       
        const descriptionMatch = descriptionHtml.match(/DESCRIPTION<\/th>\s*<td>([^<]*)<\/td>/);
        description = descriptionMatch ? descriptionMatch[1] : '';
       
        name = buildingName || `Block ${blockNumber}`;
        address = `${blockNumber ? 'Block ' + blockNumber : ''} ${streetName}`.trim();
      }
    }
    else if (filterType === 'ewaste') {
      name = properties.NAME || 'E-Waste Collection Point';
      address = properties.ADDRESSSTREETNAME || properties.FULLADDRESS || 'Address not available';
      postalCode = properties.ADDRESSPOSTALCODE || properties.POSTCODE || '';
      description = properties.DESCRIPTION || '';
    }
    else if (filterType === 'community') {
      const descriptionHtml = properties.Description || '';
     
      if (descriptionHtml) {
        const nameMatch = descriptionHtml.match(/<th>NAME<\/th> <td>([^<]*)<\/td>/);
        if (nameMatch) {
          name = nameMatch[1] || 'Community Site';
        } else {
          name = properties.Name || 'Community Site';
        }
        
        const descriptionMatch = descriptionHtml.match(/DESCRIPTION<\/th>\s*<td>([^<]*)<\/td>/);
        description = descriptionMatch ? descriptionMatch[1] : '';
      } else {
        name = properties.Name || 'Community Site';
        description = properties.DESCRIPTION || '';
      }
     
      if (name.includes('SL at ')) {
        address = name.replace('SL at ', '') + ', Singapore';
      } else if (name.includes(' at ')) {
        address = name.split(' at ')[1] + ', Singapore';
      } else if (name.includes('(') && name.includes(')')) {
        address = name.replace(/\([^)]*\)/g, '').trim() + ', Singapore';
      } else {
        address = name + ', Singapore';
      }
     
      postalCode = '';
    }
    else if (filterType === 'donation') {
      name = properties.NAME || 'Donation Center';
      address = properties.FULLADDRESS || properties.STREETNAME || 'Address not available';
      postalCode = properties.POSTCODE || '';
      description = properties.DESCRIPTION || '';
    }
   
    let lat = null;
    let lng = null;
   
    if (geometry.coordinates && geometry.coordinates.length >= 2) {
      if (geometry.type === 'Point') {
        [lng, lat] = geometry.coordinates;
      } else if (geometry.type === 'Polygon') {
        const polygonCoords = geometry.coordinates[0];
        if (polygonCoords && polygonCoords.length > 0) {
          let sumLng = 0;
          let sumLat = 0;
          let count = 0;
         
          polygonCoords.forEach(coord => {
            if (coord.length >= 2) {
              sumLng += coord[0];
              sumLat += coord[1];
              count++;
            }
          });
         
          if (count > 0) {
            lng = sumLng / count;
            lat = sumLat / count;
          }
        }
      } else if (geometry.type === 'MultiPolygon') {
        let totalLng = 0;
        let totalLat = 0;
        let totalCount = 0;
        
        geometry.coordinates.forEach(polygon => {
          const polygonCoords = polygon[0];
          if (polygonCoords && polygonCoords.length > 0) {
            polygonCoords.forEach(coord => {
              if (coord.length >= 2) {
                totalLng += coord[0];
                totalLat += coord[1];
                totalCount++;
              }
            });
          }
        });
        
        if (totalCount > 0) {
          lng = totalLng / totalCount;
          lat = totalLat / totalCount;
        }
      }
    }
   
    if (!name) {
      name = `${getTypeName(filterType)} ${index + 1}`;
    }
    if (!address || address === 'Address not available') {
      address = `${getTypeName(filterType)} Location`;
    }
    
    return {
      id: properties.OBJECTID || properties.Name || feature.id || index,
      initial: getInitialFromType(filterType),
      name: name,
      address: address,
      type: filterType,
      displayType: getTypeName(filterType),
      color: getColorFromType(filterType),
      lat: lat,
      lng: lng,
      description: description,
      postalCode: postalCode,
      geometryType: geometry.type
    };
  });
};

export const mapService = {
    async getRecyclingBins() {
        const response = await fetch(`${API_BASE_URL}/api/map/recycling-bins`);
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to fetch recycling bins');
        }
        const result = await response.json();
        return result.data;
    },

    async getEWasteBins() {
        const response = await fetch(`${API_BASE_URL}/api/map/ewaste-bins`);
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to fetch e-waste bins');
        }
        const result = await response.json();
        return result.data;
    },

    async getCommunitySites() {
        const response = await fetch(`${API_BASE_URL}/api/map/community-sites`);
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to fetch community sites');
        }
        const result = await response.json();
        return result.data;
    },

    async getDonationChannels() {
        const response = await fetch(`${API_BASE_URL}/api/map/donation-channels`);
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to fetch donation channels');
        }
        const result = await response.json();
        return result.data;
    },

    async getAllMapData() {
        const response = await fetch(`${API_BASE_URL}/api/map/all`);
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to fetch all map data');
        }
        const result = await response.json();
        return result.data;
    },

    async getCombinedLocations() {
        try {
            const allData = await this.getAllMapData();
            const transformedData = this.transformCombinedData(allData);
           
            const locationsWithCoords = transformedData.filter(loc => loc.lat && loc.lng);
           
            return locationsWithCoords;
        } catch (error) {
            throw error;
        }
    },

    transformCombinedData(allData) {
        const allLocations = [];
       
        if (allData.recyclingBins && allData.recyclingBins.features) {
            const recyclingLocations = transformApiData(allData.recyclingBins, 'recycling');
            allLocations.push(...recyclingLocations);
        }

        if (allData.ewasteBins && allData.ewasteBins.features) {
            const ewasteLocations = transformApiData(allData.ewasteBins, 'ewaste');
            allLocations.push(...ewasteLocations);
        }

        if (allData.communitySites && allData.communitySites.features) {
            const communityLocations = transformApiData(allData.communitySites, 'community');
            allLocations.push(...communityLocations);
        }

        if (allData.donationChannels && allData.donationChannels.features) {
            const donationLocations = transformApiData(allData.donationChannels, 'donation');
            allLocations.push(...donationLocations);
        }

        return allLocations;
    },

    async getTransformedRecyclingBins() {
        const data = await this.getRecyclingBins();
        return transformApiData(data, 'recycling');
    },

    async getTransformedEWasteBins() {
        const data = await this.getEWasteBins();
        return transformApiData(data, 'ewaste');
    },

    async getTransformedCommunitySites() {
        const data = await this.getCommunitySites();
        return transformApiData(data, 'community');
    },

    async getTransformedDonationChannels() {
        const data = await this.getDonationChannels();
        return transformApiData(data, 'donation');
    }
};