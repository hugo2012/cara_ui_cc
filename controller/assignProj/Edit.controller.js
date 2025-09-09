sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/Sorter",
	"../modules/Base",
	'sap/base/util/deepExtend'
], function (Controller, JSONModel, Filter, FilterOperator, Sorter, Base, deepExtend) {
	"use strict";

	const PAGE_MODE_EDIT = "edit";
	const PAGE_MODE_CREATE = "create";
	const STRUCT_MODEL_TABLE_VIEW = "view";
	const STRUCT_MODEL_TABLE_EDIT = "edit";
	const PROJ_MASTER_ASSIGNED = "Y";
	const PROJ_MASTER_UNASSIGNED = "N";
	const STRUC_MASTER_UNASSIGNED = "Y";
	const STRUC_MASTER_ASSIGNED = "";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.assignProj.Edit", {

		navBack: function (){
			if (this._oProjectModel.hasPendingChanges() || this._oStructureModel.hasPendingChanges()){
				this.openNavConfirmDialog().then(
					(sAction)=>{
						if (sAction === sap.m.MessageBox.Action.YES){
							Base.prototype.navBack.apply(this);
						}
				})
			} else {
				Base.prototype.navBack.apply(this);
			};
		},


		onInit: function () {
			//Base.prototype.onInit.apply(this);

			this.getView().setModel(new JSONModel(), "filterModel"); // Combobox data

			this._oProjectModel = this.getOwnerComponent().getModel("ProjectMaster");
			this._oStructureModel = this.getOwnerComponent().getModel("Structure");
			this._oFormModel = new JSONModel(); // For storing object info, form section
			this._oViewModel = new JSONModel(); // For detail data (structure model)
			this._oDisplayModel = new JSONModel(); // For display data, page mode, detail mode

			this.getView().setModel(this._oFormModel, "editRolloutModel");
			this.getView().setModel(this._oDisplayModel, "selectionModel");
			this.getView().setModel(this._oViewModel, "createEditModel");

			this.getOwnerComponent().getRouter().getRoute("AssignProj-edit").attachPatternMatched(this.onObjectMatched, this);

			this.oassignTable = this.byId("assignTable");
		},
		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
		},
		onObjectMatched: function (oEvent) {
			this._oFormModel.setData({});
			this._oViewModel.setData({
				projectRecords: [], // All zrolloutproject record related to this project
				assignedStrucModels: [], // struct model assigned to this project
			});
			this._oDisplayModel.setData({});
		
			var oArg = oEvent.getParameter("arguments");
			var sMode = PAGE_MODE_CREATE; // Default mode
			if (oArg && oArg["?query"] && oArg["?query"].mode) {
				sMode = oArg["?query"].mode;
			}
			this._oDisplayModel.setProperty("/pageMode", sMode);
			this._oViewModel.setProperty("/urlParams",  oArg["?query"]);

			if (sMode === PAGE_MODE_EDIT) {
				var sProjId = null;
				if (oArg && oArg["?query"] && oArg["?query"].projectid) {
					sProjId = oArg["?query"].projectid;
				} else {
					this.onEditBack();
				}

				this.refreshEditMode();
				this.byId("pgRollOutDetails").setTitle("Edit Rollout Project");
			} else {
				this.structModelTable.enableViewMode.call(this); // Open detail table in view mode
				this.byId("pgRollOutDetails").setTitle("Create Rollout Project");
			}

			this._oProjectModel.resetChanges();
			this._oStructureModel.resetChanges();

		},

		onEditBack: function () {
			this.navTo("AssignProj", "view");
		},
		onCancelBtnPress: function (editCancle) {
			var that = this;
			var bIsChanged = this.checkIfWorkingDataChanged(this.getView().getModel("editRolloutModel").getProperty("/"));
			var message = bIsChanged ? "Discard this draft?" : "Do you want to leave this page";
			sap.m.MessageBox.show(message, { //error msg box pop up//
				icon: sap.m.MessageBox.Icon.WARNING,
				title: "Warning",
				actions: [sap.m.MessageBox.Action.OK, sap.m.MessageBox.Action.CANCEL],
				onClose: function (oAction) {
					if (oAction === "OK") {
						if (editCancle === "edit") {
							that.onEditBack();
						} else {
							that.onEditBack();
						}
					}
					return true;
				}

			});
		},

		onSaveBtnPress: function () {
			let that = this;
			// Perform check must assign aleast 1 struct model
			let aAssignedStructModel  = that._oViewModel.getProperty("/assignedStrucModels");
			if (!aAssignedStructModel.find((oData) => oData?.projectRecord?.getProperty("Assigned") === PROJ_MASTER_ASSIGNED)){
				sap.m.MessageBox.error("You must assign atleast one structure model to this project !");
				return;
			}

			let sMode = that._oDisplayModel.getProperty("/pageMode");
			let aPromiseSave = [];
			that.setBusy(true);

			// Update newly created records, edited with form data
			// Delete records which is marked isRemoved
			for (let [sKey, oChange] of Object.entries(that._oProjectModel.getPendingChanges())){
				for (let [sProperty, sValue] of Object.entries(this._oFormModel.getData())){
					if (["Template", "Projid", "Vertical", "Wave", "Workstream", "Shirtsize", "Startdate", "Enddate", "Projstatus"].includes(sProperty)){
						that._oProjectModel.setProperty(`/${sKey}/${sProperty}`, sValue);	
					}
				}
		
			};

			let aProjectData = this._oViewModel.getProperty("/projectRecords");
			// Update all no changes project records with form data
			aProjectData.forEach(oProjectData => {
				for (let [sProperty, sValue] of Object.entries(this._oFormModel.getData())){
					if (["Template", "Projid", "Vertical", "Wave", "Workstream", "Shirtsize", "Startdate", "Enddate", "Projstatus"].includes(sProperty)){
						let sProjectKey = that._oProjectModel.createKey("zrolloutprojectSet", oProjectData);
						that._oProjectModel.setProperty(`/${sProjectKey}/${sProperty}`, sValue);
					}
				}
			});
			
			let pUpdateProject = new Promise((resolve, reject)=>{
				if (!that._oProjectModel.hasPendingChanges()){
					resolve();
				} else {
					that._oProjectModel.submitChanges({
						success:function(oData){
							
							let sErrorMessage = null;
							for (let oBatchRes of oData.__batchResponses){
								if (oBatchRes?.response?.statusCode && !["200", "204"].includes(oBatchRes?.response?.statusCode)){
									sErrorMessage =  JSON.parse(oBatchRes?.response?.body)?.error?.message?.value;					}
							}
		
							if (!sErrorMessage){
								resolve();
							} else {
								reject(sErrorMessage);
							}
						},
						error: function (oError){
							reject(oError.message);
						}
					})
				}
			});

			aPromiseSave.push(pUpdateProject);
			this.test = aPromiseSave;
			Promise.all(aPromiseSave)
			.then(() => {
				sap.m.MessageBox.success("Save success");
			})
			.catch((sMessage) => {
				sap.m.MessageBox.error(sMessage);
			})
			.finally(() => {
				that.setBusy(false);

				if (sMode === PAGE_MODE_CREATE){
					that.navTo("AssignProj", PAGE_MODE_EDIT, {
						mode: PAGE_MODE_EDIT,
						projectid: this._oFormModel.getProperty("/Projid")
					});
				} else {
					that.refreshEditMode();
				}
			});		
		},

		onRejectBtnPress: function (){
			this._oProjectModel.resetChanges();
			this._oStructureModel.resetChanges();
			this.refreshEditMode();
		},

		onRegionSelectionChange: function (oEvent){
			let sRegion = oEvent.getParameter("selectedItem").getBindingContext("createEditModel").getObject();
			console.log(sRegion);
		},
		
		// Enable page edit mode
		// Fill form with project data
		// Open detail section in view mode with assigned structure models
		refreshEditMode: function (){
			let sProjectId = this._oViewModel.getProperty("/urlParams/projectid");
			let that = this;
			that._oDisplayModel.setProperty("/pageMode", PAGE_MODE_EDIT);
			return that.getService().getAllRolloutProject().then(
				function (aData) {
					aData = aData.filter((oItem) => oItem.Projid === sProjectId).reverse();
					let mCheckMap = {};
					let aFilteredData = aData.reduce(function (aSum, oData) {
						let sKey =  that._oStructureModel.createKey("StructureMaster", that.mapper.projectRecord2StructModelKeyObj(oData));

						if (!mCheckMap[sKey]){
							aSum.push(oData);
							mCheckMap[sKey] = true;
						}

						return aSum;
					}, []);

					if (aFilteredData.length <= 0) {
						return Promise.reject();
					} else {
						return aFilteredData;
					}
				}
			)
			.then((aProjectData)=> {
				that._oFormModel.setData(aProjectData[0]);
				that._oViewModel.setProperty("/projectRecords", aProjectData);

				// // Try to build possible regions
				// let mRegionSet = new Set();
				// aProjectData.forEach(({Region}) => {
				// 	mRegionSet.add(Region);
				// })
				// that._oViewModel.setProperty("/regions",  Array.from(mRegionSet));

				//  Try to find assigned StructMaster records from zrolloutproject records
				// 	Cache all structure models first
				return that.getService().getAllStructModels().then((aStrucModel)=> {

					// Build data for detail section, try to find the structure model record also
					// When assign, unassign the structure model record is needed
					let aAssignedStructModel = aProjectData.reduce((aSum, oProjectData)=> {
						// A zrolloutproject record is simply a combination of project and structure model

						let sProjectKey = that._oProjectModel.createKey("zrolloutprojectSet", oProjectData);
						let sStructModelKey = that._oStructureModel.createKey("StructureMaster", this.mapper.projectRecord2StructModelKeyObj(oProjectData));

						// structModel record should always exist
						let oSavedStructModel = that._oStructureModel.getProperty(`/${sStructModelKey}`);
						if (oSavedStructModel){
							aSum.push({
								... oSavedStructModel,
								projectRecord: that._oProjectModel.getContext(`/${sProjectKey}`),
								structModelrecord: that._oStructureModel.getContext(`/${sStructModelKey}`),
							});
						} else {
							// If savedStructModel is not exist then may be there is some data error
							// Should not show this in valid zrolloutproject record
						}
						return aSum;
					}, []);

					that._oViewModel.setProperty("/assignedStrucModels", aAssignedStructModel);
					return aAssignedStructModel;
				});
			})
			.catch(()=>{
				that.onEditBack();
			})
			.finally(() => {
				that.structModelTable.enableViewMode.call(that); // Open detail table in view mode
			})
		},

		structModelTable: {
			// Table mode
			mode: STRUCT_MODEL_TABLE_VIEW,
			// Store the filter when switch view, edit for later use
			_oAssignFilter: new sap.ui.model.Filter("projectRecord", function (oProjectRecord){
				return oProjectRecord?.getProperty("Assigned") === PROJ_MASTER_ASSIGNED;
			}),
			// This column table filter will be created when user filter on table column header
			_oColumnFilter: new sap.ui.model.Filter(),

			onAssignBtnPress: function (oEvent){
				let oContext =  oEvent.getSource().getBindingContext("createEditModel");
				let sPath = oContext.getPath();
				let oData = oContext.getObject();
				// Check if the data is saved to backend but being unassigned and assign again
				if (oData.projectRecord){
					// For this case project record is already exist no need to create new one
					this._oProjectModel.setProperty(`${oData.projectRecord.getPath()}/Unassigned`, STRUC_MASTER_ASSIGNED);
				}else {
					// project record isn't exist
					// Assign structure model to project by creating new zrolloutproject record
					oData.projectRecord = this._oProjectModel.createEntry("zrolloutprojectSet", {
						properties: this.mapper.structModel2ProjectRecord.call(this, oData.structModelrecord.getObject())
					});
				}

				this._oProjectModel.setProperty(`${oData.projectRecord.getPath()}/Assigned`, PROJ_MASTER_ASSIGNED);

				// Refresh the table
				// Binding.refresh(true) doesn't work
				var oBindingInfo = this.oassignTable.getBindingInfo("rows");
				this.oassignTable.unbindRows();
				this.oassignTable.bindRows(oBindingInfo);
			},

			onUnassignedBtnPress: function (oEvent){
				let oContext = oEvent.getSource().getBindingContext("createEditModel");
				let sPath = oContext.getPath();
				let oData = oContext.getObject();
				// Check if the data is saved to backend
				if (oData.projectRecord && !oData.projectRecord.created()){
					// The project record have been saved in backend
					// Mark the structure model as not yet assigned
					this._oProjectModel.setProperty(`${oData.projectRecord.getPath()}/Assigned`, PROJ_MASTER_UNASSIGNED);
					// Mark it as deleted
					this._oProjectModel.setProperty(`${oData.projectRecord.getPath()}/Unassigned`, STRUC_MASTER_UNASSIGNED);
				} else {
					// The project record haven't been saved to backend
					// Perform draft delete
					this._oProjectModel.deleteCreatedEntry(oData.projectRecord);
					oData.projectRecord = null;
				}

				// Refresh the table
				// Binding.refresh(true) doesn't work
				var oBindingInfo = this.oassignTable.getBindingInfo("rows");
				this.oassignTable.unbindRows();
				this.oassignTable.bindRows(oBindingInfo);
			},

			onModeChange: function (oEvent){
				let sKey = oEvent.getParameter("item").getKey();
				if (sKey === STRUCT_MODEL_TABLE_EDIT){
					this.structModelTable.enableEditMode.call(this);
				} else {
					this.structModelTable.enableViewMode.call(this);
				}
			},

			onFilter: function (oEvent){
				oEvent.preventDefault();

				// Clone and modified from sap.ui.table.Column source
				var sValue = oEvent.getParameter("value");
				var oFilterColumn = oEvent.getParameter("column");
				var aFilters = [];
				oFilterColumn.setProperty("filtered", !!sValue, true);
				oFilterColumn.setProperty("filterValue", sValue, true);

				for (let oColumn of this.oassignTable.getColumns()) {
					let oFilter, sState;

					try {
						oFilter = oColumn._getFilter();
						sState = sap.ui.core.ValueState.None;
					} catch (e) {
						sState = sap.ui.core.ValueState.Error;
					}
					if (oFilter) {
						aFilters.push(oFilter);
					}

					oColumn._updateIcons();
				}


				// Build column filter
				this._oColumnFilter = new Filter({
					filters: aFilters,
					and: true
				})
				this.structModelTable.updateTableFilterBaseOnCurMode.call(this);
			},

			enableEditMode: function (oEvent){
				let that = this;
				// Enable edit mode with temp data
				this.structModelTable.mode = STRUCT_MODEL_TABLE_EDIT;
				this._oDisplayModel.setProperty("/structModelTableMode", this.structModelTable.mode);
				// Create temp data from assigned and non assigned structure model 
				that.getService().getAllStructModels().then((aStrucModel)=> {
					// Find all non assigned structure models
					let aNonAssignedStrucModel =  aStrucModel.filter((oStructModel) => oStructModel.Assigned != STRUC_MASTER_ASSIGNED)
						.map((oStructModel)=> {
							let sStructModelKey = that._oStructureModel.createKey("StructureMaster", oStructModel);
							return {
								...oStructModel,
								structModelrecord: this._oStructureModel.getContext(`/${sStructModelKey}`)
							}
						})
					// Build possible structure model that are able to be assigned
					let aPossibleStrucModel = []
					let aAssignedStructModel = that._oViewModel.getProperty("/assignedStrucModels");
					aNonAssignedStrucModel.forEach((onNewStrucModel)=> {
						// Check is this structure model is assigned
						let bIsExist = false;
						aAssignedStructModel.forEach((oAssignedStrucModel)=> {
							if (oAssignedStrucModel.structModelrecord.getPath() === onNewStrucModel.structModelrecord.getPath()){
								bIsExist = true;
							}
						})

						if (!bIsExist) {
							aPossibleStrucModel.push(onNewStrucModel);
						}

					})

					aPossibleStrucModel = aAssignedStructModel.concat(aPossibleStrucModel);
					that._oViewModel.setProperty("/assignedStrucModels", aPossibleStrucModel);
					this.structModelTable.updateTableFilterBaseOnCurMode.call(this);
				});
			
			},

			enableViewMode: function () {
				this.structModelTable.mode = STRUCT_MODEL_TABLE_VIEW;
				this._oDisplayModel.setProperty("/structModelTableMode", this.structModelTable.mode);
				this.structModelTable.updateTableFilterBaseOnCurMode.call(this);
			},

			updateTableFilterBaseOnCurMode: function (){
				if (this.structModelTable.mode === STRUCT_MODEL_TABLE_VIEW){
					// In view mode apply assigned filter
					this.oassignTable.getBinding().filter([this.structModelTable._oColumnFilter, this.structModelTable._oAssignFilter])
				} else {
					// In edit mode mustn't apply assigned filter
					this.oassignTable.getBinding().filter([this.structModelTable._oColumnFilter]);
				}
			},

			isAssigned: function (oProjectRecord){
				if (oProjectRecord && oProjectRecord.getProperty('Assigned') === PROJ_MASTER_ASSIGNED){
					return true;
				} else {
					return false;
				}
			}
		},

		mapper: {
			// Return key object of Struct Model 
			projectRecord2StructModelKeyObj: function (oProjectData){
				return {
					Ub : oProjectData.Ub,
					Gb : oProjectData.Gb,
					Region: oProjectData.Region,
					Country: oProjectData.Country,
					Legal: oProjectData.Legal,
					R3cocode: oProjectData.R3cocode,
					S4cocode: oProjectData.Cocode,
					S4plant: oProjectData.Plant,
					R3plant: oProjectData.R3plant,
					Uuid: oProjectData.Uuid
				}
			},

			structModel2ProjectRecord: function (oStructModel){
				return {
					GbId: "",
					Uuid: oStructModel.Uuid,
					Region: oStructModel.Region,
					SalesorgR3: oStructModel.R3orgunit,
					PlantType: "",
					SalesorgS4: oStructModel.S4orgunit,
					DivisionR3: "",
					Projid: "", // Merge with form data
					Cocode: oStructModel.S4cocode,
					DivisionS4: "",
					DistriChR3: "",
					Legal: oStructModel.Legal,
					DistriChS4: "",
					Plant: oStructModel.S4plant,
					PurOrgR3: "",
					Wave: "",// Merge with form data
					PurOrgS4: "",
					R3cocode: oStructModel.R3cocode,
					Workstream: "", // Merge with form data
					Country: "", // Merge with form data
					R3plant: oStructModel.R3plant,
					Plantdesc: "",
					Shirtsize: "",  // Merge with form data
					Template: "",
					Vertical: "",// Merge with form data,
					Unassigned: STRUC_MASTER_ASSIGNED, // Flag if assignation is deleted
					Assigned: PROJ_MASTER_ASSIGNED, // Assign flag of structure model entity
					Ub: oStructModel.Ub,
					Gb: oStructModel.Gb
				}
			}

			
			
		}
	});

});