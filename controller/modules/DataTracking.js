sap.ui.define([], function () {
	"use strict";
    // Checking if data is change
    return class {
        constructor (funcGetTrackingData){
            this._storedTrackingData = null;
            this._funcGetTrackingData = funcGetTrackingData;
        }

        getTrackingData (oController){
            if (this._funcGetTrackingData){
                return this._funcGetTrackingData(oController);
            } else {
                return null;
            }
        }
        // Children class should override this
        setBeforeChangePoint (oController) {
            let oData = this.getTrackingData(oController);
            if (oData) {
                this._storedTrackingData = JSON.parse(JSON.stringify(oData));
            } else {
                this._storedTrackingData = null;
            }
        }
        checkIfDataIsChanged (oController) {
            let oCurrentData = this.getTrackingData(oController);
            if (!this._storedTrackingData) {
                return false;
            }

            return JSON.stringify(this._storedTrackingData) !== JSON.stringify(oCurrentData);
        }
    }
});